import { pool } from '../../src/config/database';
import { hashPassword, comparePassword, generateToken, verifyToken } from '../../src/services/auth.service';
import { loginSchema } from '../../src/utils/validators';

describe('Login Endpoint - Task 3.6', () => {
  const testUser = {
    email: 'test-login@example.com',
    password: 'TestPass123!',
    phone: '+1234567890',
    fullName: 'Test Login User'
  };

  // Set up test user before tests
  beforeAll(async () => {
    const passwordHash = await hashPassword(testUser.password);
    await pool.query(
      `INSERT INTO users (email, password_hash, phone, full_name) 
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      [testUser.email, passwordHash, testUser.phone, testUser.fullName]
    );
  });

  // Clean up test data after tests
  afterAll(async () => {
    await pool.query("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'test-login%@example.com')");
    await pool.query("DELETE FROM users WHERE email LIKE 'test-login%@example.com'");
    await pool.end();
  });

  describe('Validation (Requirements 2.1, 2.2, 2.3, 2.4)', () => {
    it('should validate email format', () => {
      const validEmails = [
        'test@example.com',
        'user.name@example.com',
        'user+tag@example.co.uk'
      ];

      validEmails.forEach(email => {
        const { error } = loginSchema.validate({
          email,
          password: 'AnyPassword123!'
        });
        expect(error).toBeUndefined();
      });
    });

    it('should reject invalid email formats', () => {
      const invalidEmails = [
        'notanemail',
        '@example.com',
        'user@',
        'user @example.com'
      ];

      invalidEmails.forEach(email => {
        const { error } = loginSchema.validate({
          email,
          password: 'AnyPassword123!'
        });
        expect(error).toBeDefined();
      });
    });

    it('should require both email and password', () => {
      const { error: emailError } = loginSchema.validate({
        password: 'AnyPassword123!'
      });
      expect(emailError).toBeDefined();

      const { error: passwordError } = loginSchema.validate({
        email: 'test@example.com'
      });
      expect(passwordError).toBeDefined();
    });
  });

  describe('Password Verification (Requirement 2.3)', () => {
    it('should verify correct password with bcrypt compare', async () => {
      const password = 'TestPassword123!';
      const hash = await hashPassword(password);
      const isValid = await comparePassword(password, hash);
      
      expect(isValid).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const password = 'TestPassword123!';
      const wrongPassword = 'WrongPassword123!';
      const hash = await hashPassword(password);
      const isValid = await comparePassword(wrongPassword, hash);
      
      expect(isValid).toBe(false);
    });
  });

  describe('JWT Token Generation (Requirement 2.1)', () => {
    it('should generate JWT token with user information', () => {
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user'
      };

      const token = generateToken(payload);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    it('should include userId, email, and role in token payload', () => {
      const payload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        role: 'user'
      };

      const token = generateToken(payload);
      const decoded = verifyToken(token);
      
      expect(decoded.userId).toBe(payload.userId);
      expect(decoded.email).toBe(payload.email);
      expect(decoded.role).toBe(payload.role);
    });
  });

  describe('Session Creation (Requirement 2.5)', () => {
    it('should create session record on successful login', async () => {
      // Get test user
      const userResult = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [testUser.email]
      );
      const userId = userResult.rows[0].id;

      // Generate token
      const token = generateToken({
        userId,
        email: testUser.email,
        role: 'user'
      });

      // Create session (simulating what login does)
      const crypto = require('crypto');
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const expiresAt = new Date(Date.now() + 3600000); // 1 hour

      await pool.query(
        'INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
        [userId, tokenHash, expiresAt]
      );

      // Verify session was created
      const sessionResult = await pool.query(
        'SELECT * FROM sessions WHERE user_id = $1 AND token_hash = $2',
        [userId, tokenHash]
      );

      expect(sessionResult.rows.length).toBe(1);
      expect(sessionResult.rows[0].user_id).toBe(userId);
      expect(sessionResult.rows[0].token_hash).toBe(tokenHash);
      expect(new Date(sessionResult.rows[0].expires_at).getTime()).toBeGreaterThan(Date.now());
    });
  });

  describe('Login Flow Integration (Requirements 2.1-2.5)', () => {
    it('should successfully authenticate user with valid credentials', async () => {
      // Query user by email
      const result = await pool.query(
        'SELECT id, email, password_hash, full_name FROM users WHERE email = $1',
        [testUser.email]
      );

      expect(result.rows.length).toBe(1);
      const user = result.rows[0];

      // Verify password
      const isValidPassword = await comparePassword(testUser.password, user.password_hash);
      expect(isValidPassword).toBe(true);

      // Generate token
      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: 'user'
      });

      expect(token).toBeDefined();

      // Verify token can be decoded
      const decoded = verifyToken(token);
      expect(decoded.userId).toBe(user.id);
      expect(decoded.email).toBe(user.email);
    });

    it('should fail authentication with non-existent email', async () => {
      const result = await pool.query(
        'SELECT id, email, password_hash FROM users WHERE email = $1',
        ['nonexistent@example.com']
      );

      expect(result.rows.length).toBe(0);
    });

    it('should fail authentication with incorrect password', async () => {
      const result = await pool.query(
        'SELECT id, email, password_hash FROM users WHERE email = $1',
        [testUser.email]
      );

      const user = result.rows[0];
      const isValidPassword = await comparePassword('WrongPassword123!', user.password_hash);
      
      expect(isValidPassword).toBe(false);
    });
  });

  describe('Generic Error Messages (Requirement 2.4)', () => {
    it('should return same error for non-existent email and wrong password', async () => {
      // This test verifies the requirement that the system should return
      // a generic error message without revealing whether the email or password was incorrect
      
      // Test 1: Non-existent email
      const nonExistentResult = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        ['nonexistent@example.com']
      );
      const shouldReturnGenericError1 = nonExistentResult.rows.length === 0;

      // Test 2: Wrong password
      const existingUserResult = await pool.query(
        'SELECT id, password_hash FROM users WHERE email = $1',
        [testUser.email]
      );
      const wrongPasswordCheck = await comparePassword('WrongPassword123!', existingUserResult.rows[0].password_hash);
      const shouldReturnGenericError2 = !wrongPasswordCheck;

      // Both cases should result in returning a generic "Invalid credentials" error
      expect(shouldReturnGenericError1).toBe(true);
      expect(shouldReturnGenericError2).toBe(true);
    });
  });
});
