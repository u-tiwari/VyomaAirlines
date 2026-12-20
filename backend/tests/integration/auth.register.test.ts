import { pool } from '../../src/config/database';
import { hashPassword } from '../../src/services/auth.service';
import { registerSchema } from '../../src/utils/validators';

describe('Registration Endpoint - Task 3.4', () => {
  // Clean up test data after tests
  afterAll(async () => {
    await pool.query("DELETE FROM users WHERE email LIKE 'test%@example.com'");
    await pool.end();
  });

  describe('Validation (Requirements 1.1, 1.2, 1.4, 1.8)', () => {
    it('should validate email format (RFC 5322)', () => {
      const validEmails = [
        'test@example.com',
        'user.name@example.com',
        'user+tag@example.co.uk',
        'user_name@example-domain.com'
      ];

      validEmails.forEach(email => {
        const { error } = registerSchema.validate({
          email,
          password: 'ValidPass123!',
          phone: '+1234567890',
          fullName: 'Test User'
        });
        expect(error).toBeUndefined();
      });
    });

    it('should reject invalid email formats', () => {
      const invalidEmails = [
        'notanemail',
        '@example.com',
        'user@',
        'user @example.com',
        'user@.com'
      ];

      invalidEmails.forEach(email => {
        const { error } = registerSchema.validate({
          email,
          password: 'ValidPass123!',
          phone: '+1234567890',
          fullName: 'Test User'
        });
        expect(error).toBeDefined();
      });
    });

    it('should validate password strength requirements', () => {
      const validPasswords = [
        'ValidPass123!',
        'Str0ng@Pass',
        'MyP@ssw0rd'
      ];

      validPasswords.forEach(password => {
        const { error } = registerSchema.validate({
          email: 'test@example.com',
          password,
          phone: '+1234567890',
          fullName: 'Test User'
        });
        expect(error).toBeUndefined();
      });
    });

    it('should reject weak passwords', () => {
      const weakPasswords = [
        'short',           // Too short
        'nouppercase1!',   // No uppercase
        'NOLOWERCASE1!',   // No lowercase
        'NoNumbers!',      // No numbers
        'NoSpecial123',    // No special character
        'weakpass'         // Multiple violations
      ];

      weakPasswords.forEach(password => {
        const { error } = registerSchema.validate({
          email: 'test@example.com',
          password,
          phone: '+1234567890',
          fullName: 'Test User'
        });
        expect(error).toBeDefined();
      });
    });

    it('should validate phone number format', () => {
      const validPhones = [
        '+1234567890',
        '+12345678901234',
        '+919876543210'
      ];

      validPhones.forEach(phone => {
        const { error } = registerSchema.validate({
          email: 'test@example.com',
          password: 'ValidPass123!',
          phone,
          fullName: 'Test User'
        });
        expect(error).toBeUndefined();
      });
    });

    it('should reject invalid phone formats', () => {
      const invalidPhones = [
        '123',             // Too short
        'abc123',          // Contains letters
        '+12'              // Too short (only 2 digits after +)
      ];

      invalidPhones.forEach(phone => {
        const { error } = registerSchema.validate({
          email: 'test@example.com',
          password: 'ValidPass123!',
          phone,
          fullName: 'Test User'
        });
        expect(error).toBeDefined();
      });
    });

    it('should require all fields', () => {
      const { error } = registerSchema.validate({
        email: 'test@example.com'
        // Missing password, phone, fullName
      });
      expect(error).toBeDefined();
      expect(error?.details.length).toBeGreaterThan(0);
    });
  });

  describe('Database Operations (Requirements 1.5, 1.6, 1.7)', () => {
    it('should hash password with bcrypt cost factor 10', async () => {
      const password = 'TestPassword123!';
      const hash = await hashPassword(password);
      
      // Verify bcrypt format and cost factor
      expect(hash).toMatch(/^\$2[aby]\$10\$/);
    });

    it('should create user record in database', async () => {
      const testUser = {
        email: 'test-create@example.com',
        password: 'TestPass123!',
        phone: '+1234567890',
        fullName: 'Test Create User'
      };

      const passwordHash = await hashPassword(testUser.password);

      const result = await pool.query(
        `INSERT INTO users (email, password_hash, phone, full_name) 
         VALUES ($1, $2, $3, $4) 
         RETURNING id, email, phone, full_name, created_at`,
        [testUser.email, passwordHash, testUser.phone, testUser.fullName]
      );

      expect(result.rows.length).toBe(1);
      expect(result.rows[0].email).toBe(testUser.email);
      expect(result.rows[0].phone).toBe(testUser.phone);
      expect(result.rows[0].full_name).toBe(testUser.fullName);
      expect(result.rows[0].id).toBeDefined();
      expect(result.rows[0].created_at).toBeDefined();
    });

    it('should detect duplicate email', async () => {
      const testUser = {
        email: 'test-duplicate@example.com',
        password: 'TestPass123!',
        phone: '+1234567890',
        fullName: 'Test Duplicate User'
      };

      const passwordHash = await hashPassword(testUser.password);

      // Insert first user
      await pool.query(
        `INSERT INTO users (email, password_hash, phone, full_name) 
         VALUES ($1, $2, $3, $4)`,
        [testUser.email, passwordHash, testUser.phone, testUser.fullName]
      );

      // Check for duplicate
      const existingUser = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [testUser.email]
      );

      expect(existingUser.rows.length).toBeGreaterThan(0);
    });

    it('should prevent duplicate email insertion', async () => {
      const testUser = {
        email: 'test-unique@example.com',
        password: 'TestPass123!',
        phone: '+1234567890',
        fullName: 'Test Unique User'
      };

      const passwordHash = await hashPassword(testUser.password);

      // Insert first user
      await pool.query(
        `INSERT INTO users (email, password_hash, phone, full_name) 
         VALUES ($1, $2, $3, $4)`,
        [testUser.email, passwordHash, testUser.phone, testUser.fullName]
      );

      // Try to insert duplicate - should fail
      await expect(
        pool.query(
          `INSERT INTO users (email, password_hash, phone, full_name) 
           VALUES ($1, $2, $3, $4)`,
          [testUser.email, passwordHash, testUser.phone, testUser.fullName]
        )
      ).rejects.toThrow();
    });
  });
});
