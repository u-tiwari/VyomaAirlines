import request from 'supertest';
import express, { Express } from 'express';
import cookieParser from 'cookie-parser';
import { pool } from '../../src/config/database';
import authRoutes from '../../src/routes/auth.routes';
import seatsRoutes from '../../src/routes/seats.routes';
import { errorHandler } from '../../src/middleware/errorHandler';
import { hashPassword } from '../../src/services/auth.service';
import crypto from 'crypto';

/**
 * Authentication Flow Integration Tests
 * 
 * **Validates: Requirements 2.1-2.8, 4.1-4.6**
 * 
 * These tests verify the complete authentication flow including:
 * 1. Registration → Login → Protected Route Access
 * 2. Password Reset Flow
 * 3. Session Invalidation
 */

describe('Authentication Flow Integration Tests', () => {
  let app: Express;

  beforeAll(() => {
    // Create Express app with all necessary middleware
    app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use('/api/auth', authRoutes);
    app.use('/api/seats', seatsRoutes);
    app.use(errorHandler);
  });

  afterAll(async () => {
    // Clean up test data
    await pool.query("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'flow-test%@example.com')");
    await pool.query("DELETE FROM users WHERE email LIKE 'flow-test%@example.com'");
    await pool.end();
  });

  /**
   * Test Suite 1: Complete Registration → Login → Protected Route Access
   * Requirements: 2.1-2.8
   */
  describe('Complete User Journey: Registration → Login → Protected Route', () => {
    const testUser = {
      email: 'flow-test-journey@example.com',
      password: 'SecurePass123!',
      phone: '+1234567890',
      fullName: 'Flow Test User'
    };

    beforeEach(async () => {
      // Clean up before each test
      await pool.query("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email = $1)", [testUser.email]);
      await pool.query("DELETE FROM users WHERE email = $1", [testUser.email]);
    });

    it('should complete full flow: register → login → access protected route', async () => {
      // Step 1: Register new user
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send(testUser);

      expect(registerResponse.status).toBe(201);
      expect(registerResponse.body.success).toBe(true);
      expect(registerResponse.body.message).toMatch(/registration successful/i);

      // Verify user was created in database
      const userCheck = await pool.query(
        'SELECT id, email, full_name FROM users WHERE email = $1',
        [testUser.email]
      );
      expect(userCheck.rows.length).toBe(1);
      expect(userCheck.rows[0].email).toBe(testUser.email);

      // Step 2: Login with registered credentials
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.success).toBe(true);
      expect(loginResponse.body.user).toBeDefined();
      expect(loginResponse.body.user.email).toBe(testUser.email);

      // Extract JWT token from cookie
      const cookies = loginResponse.headers['set-cookie'];
      expect(cookies).toBeDefined();
      expect(Array.isArray(cookies)).toBe(true);
      
      const authCookie = cookies.find((cookie: string) => cookie.startsWith('auth_token='));
      expect(authCookie).toBeDefined();

      // Verify session was created
      const sessionCheck = await pool.query(
        'SELECT * FROM sessions WHERE user_id = $1 AND expires_at > NOW()',
        [userCheck.rows[0].id]
      );
      expect(sessionCheck.rows.length).toBeGreaterThan(0);

      // Step 3: Access protected route with JWT cookie
      const protectedResponse = await request(app)
        .get('/api/seats/lock/test-lock-id/status')
        .set('Cookie', cookies);

      // Should not get 401 (authentication required)
      // May get 404 or other error since lock doesn't exist, but not 401
      expect(protectedResponse.status).not.toBe(401);
    });

    it('should reject access to protected route without authentication', async () => {
      // Try to access protected route without logging in
      const response = await request(app)
        .get('/api/seats/lock/test-lock-id/status');

      expect(response.status).toBe(401);
      expect(response.body.error).toMatch(/authentication required/i);
    });

    it('should reject access with invalid JWT token', async () => {
      const response = await request(app)
        .get('/api/seats/lock/test-lock-id/status')
        .set('Cookie', ['auth_token=invalid.jwt.token']);

      expect(response.status).toBe(401);
      expect(response.body.error).toMatch(/invalid token|authentication required/i);
    });

    it('should reject login with incorrect password after successful registration', async () => {
      // Register user
      await request(app)
        .post('/api/auth/register')
        .send(testUser);

      // Try to login with wrong password
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: 'WrongPassword123!'
        });

      expect(loginResponse.status).toBe(401);
      expect(loginResponse.body.error).toMatch(/invalid credentials/i);
    });
  });

  /**
   * Test Suite 2: Password Reset Flow
   * Requirements: 4.1-4.6
   */
  describe('Password Reset Flow', () => {
    const testUser = {
      email: 'flow-test-reset@example.com',
      password: 'OriginalPass123!',
      phone: '+1234567890',
      fullName: 'Reset Test User'
    };

    beforeAll(async () => {
      // Create test user
      await pool.query("DELETE FROM users WHERE email = $1", [testUser.email]);
      const passwordHash = await hashPassword(testUser.password);
      await pool.query(
        'INSERT INTO users (email, password_hash, phone, full_name) VALUES ($1, $2, $3, $4)',
        [testUser.email, passwordHash, testUser.phone, testUser.fullName]
      );
    });

    afterAll(async () => {
      await pool.query("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email = $1)", [testUser.email]);
      await pool.query("DELETE FROM users WHERE email = $1", [testUser.email]);
    });

    it('should complete password reset flow: request → reset → login with new password', async () => {
      // Step 1: Request password reset
      const requestResponse = await request(app)
        .post('/api/auth/request-reset')
        .send({ email: testUser.email });

      expect(requestResponse.status).toBe(200);
      expect(requestResponse.body.success).toBe(true);
      expect(requestResponse.body.message).toMatch(/reset link sent|password reset email/i);

      // Verify reset token was created in database
      const userResult = await pool.query(
        'SELECT id, reset_token, reset_token_expires FROM users WHERE email = $1',
        [testUser.email]
      );
      expect(userResult.rows.length).toBe(1);
      expect(userResult.rows[0].reset_token).toBeDefined();
      expect(userResult.rows[0].reset_token_expires).toBeDefined();
      
      const resetToken = userResult.rows[0].reset_token;
      const expiresAt = new Date(userResult.rows[0].reset_token_expires);
      expect(expiresAt.getTime()).toBeGreaterThan(Date.now());

      // Step 2: Reset password with valid token
      const newPassword = 'NewSecurePass123!';
      const resetResponse = await request(app)
        .post('/api/auth/reset-password')
        .send({
          token: resetToken,
          newPassword: newPassword
        });

      expect(resetResponse.status).toBe(200);
      expect(resetResponse.body.success).toBe(true);
      expect(resetResponse.body.message).toMatch(/password reset successful/i);

      // Verify reset token was cleared
      const tokenCheck = await pool.query(
        'SELECT reset_token, reset_token_expires FROM users WHERE email = $1',
        [testUser.email]
      );
      expect(tokenCheck.rows[0].reset_token).toBeNull();
      expect(tokenCheck.rows[0].reset_token_expires).toBeNull();

      // Step 3: Login with new password
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: newPassword
        });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.success).toBe(true);
      expect(loginResponse.body.user.email).toBe(testUser.email);

      // Step 4: Verify old password no longer works
      const oldPasswordResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        });

      expect(oldPasswordResponse.status).toBe(401);
      expect(oldPasswordResponse.body.error).toMatch(/invalid credentials/i);
    });

    it('should reject password reset with expired token', async () => {
      // Create user with expired reset token
      const expiredUser = {
        email: 'flow-test-expired@example.com',
        password: 'TestPass123!',
        phone: '+1234567890',
        fullName: 'Expired Token User'
      };

      await pool.query("DELETE FROM users WHERE email = $1", [expiredUser.email]);
      const passwordHash = await hashPassword(expiredUser.password);
      const expiredToken = crypto.randomBytes(32).toString('hex');
      const expiredDate = new Date(Date.now() - 3600000); // 1 hour ago

      await pool.query(
        `INSERT INTO users (email, password_hash, phone, full_name, reset_token, reset_token_expires) 
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [expiredUser.email, passwordHash, expiredUser.phone, expiredUser.fullName, expiredToken, expiredDate]
      );

      // Try to reset with expired token
      const resetResponse = await request(app)
        .post('/api/auth/reset-password')
        .send({
          token: expiredToken,
          newPassword: 'NewPassword123!'
        });

      expect(resetResponse.status).toBe(400);
      expect(resetResponse.body.error).toMatch(/expired|invalid/i);

      // Cleanup
      await pool.query("DELETE FROM users WHERE email = $1", [expiredUser.email]);
    });

    it('should reject password reset with invalid token', async () => {
      const resetResponse = await request(app)
        .post('/api/auth/reset-password')
        .send({
          token: 'invalid-token-that-does-not-exist',
          newPassword: 'NewPassword123!'
        });

      expect(resetResponse.status).toBe(400);
      expect(resetResponse.body.error).toMatch(/invalid|not found/i);
    });

    it('should enforce password strength requirements during reset', async () => {
      // Request reset
      await request(app)
        .post('/api/auth/request-reset')
        .send({ email: testUser.email });

      const userResult = await pool.query(
        'SELECT reset_token FROM users WHERE email = $1',
        [testUser.email]
      );
      const resetToken = userResult.rows[0].reset_token;

      // Try to reset with weak password
      const weakPasswords = [
        'short',
        'nouppercase1!',
        'NOLOWERCASE1!',
        'NoNumbers!',
        'NoSpecial123'
      ];

      for (const weakPassword of weakPasswords) {
        const resetResponse = await request(app)
          .post('/api/auth/reset-password')
          .send({
            token: resetToken,
            newPassword: weakPassword
          });

        expect(resetResponse.status).toBe(400);
        expect(resetResponse.body.error).toBeDefined();
      }
    });
  });

  /**
   * Test Suite 3: Session Invalidation
   * Requirements: 4.6, 2.5, 2.7
   */
  describe('Session Invalidation', () => {
    const testUser = {
      email: 'flow-test-session@example.com',
      password: 'SessionPass123!',
      phone: '+1234567890',
      fullName: 'Session Test User'
    };

    beforeAll(async () => {
      // Create test user
      await pool.query("DELETE FROM users WHERE email = $1", [testUser.email]);
      const passwordHash = await hashPassword(testUser.password);
      await pool.query(
        'INSERT INTO users (email, password_hash, phone, full_name) VALUES ($1, $2, $3, $4)',
        [testUser.email, passwordHash, testUser.phone, testUser.fullName]
      );
    });

    afterAll(async () => {
      await pool.query("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email = $1)", [testUser.email]);
      await pool.query("DELETE FROM users WHERE email = $1", [testUser.email]);
    });

    it('should invalidate all sessions after password reset', async () => {
      // Step 1: Login to create first session
      const login1Response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        });

      expect(login1Response.status).toBe(200);
      const cookies1 = login1Response.headers['set-cookie'];

      // Step 2: Login again to create second session (simulate multiple devices)
      const login2Response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        });

      expect(login2Response.status).toBe(200);
      const cookies2 = login2Response.headers['set-cookie'];

      // Verify both sessions exist
      const userResult = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [testUser.email]
      );
      const userId = userResult.rows[0].id;

      const sessionsCheck = await pool.query(
        'SELECT * FROM sessions WHERE user_id = $1 AND expires_at > NOW()',
        [userId]
      );
      expect(sessionsCheck.rows.length).toBe(2);

      // Step 3: Request password reset
      await request(app)
        .post('/api/auth/request-reset')
        .send({ email: testUser.email });

      const tokenResult = await pool.query(
        'SELECT reset_token FROM users WHERE email = $1',
        [testUser.email]
      );
      const resetToken = tokenResult.rows[0].reset_token;

      // Step 4: Reset password
      const newPassword = 'NewSessionPass123!';
      const resetResponse = await request(app)
        .post('/api/auth/reset-password')
        .send({
          token: resetToken,
          newPassword: newPassword
        });

      expect(resetResponse.status).toBe(200);

      // Step 5: Verify all old sessions are invalidated
      const invalidatedSessions = await pool.query(
        'SELECT * FROM sessions WHERE user_id = $1 AND expires_at > NOW()',
        [userId]
      );
      expect(invalidatedSessions.rows.length).toBe(0);

      // Step 6: Try to access protected route with old session tokens
      const protected1Response = await request(app)
        .get('/api/seats/lock/test-lock-id/status')
        .set('Cookie', cookies1);

      expect(protected1Response.status).toBe(401);
      expect(protected1Response.body.error).toMatch(/session expired|authentication required/i);

      const protected2Response = await request(app)
        .get('/api/seats/lock/test-lock-id/status')
        .set('Cookie', cookies2);

      expect(protected2Response.status).toBe(401);
      expect(protected2Response.body.error).toMatch(/session expired|authentication required/i);

      // Step 7: Verify new login works with new password
      const newLoginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: newPassword
        });

      expect(newLoginResponse.status).toBe(200);
      expect(newLoginResponse.body.success).toBe(true);
    });

    it('should reject access with expired session', async () => {
      // Login to create session
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        });

      const cookies = loginResponse.headers['set-cookie'];

      // Manually expire the session in database
      const userResult = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [testUser.email]
      );
      const userId = userResult.rows[0].id;

      await pool.query(
        'UPDATE sessions SET expires_at = NOW() - INTERVAL \'1 hour\' WHERE user_id = $1',
        [userId]
      );

      // Try to access protected route with expired session
      const protectedResponse = await request(app)
        .get('/api/seats/lock/test-lock-id/status')
        .set('Cookie', cookies);

      expect(protectedResponse.status).toBe(401);
      expect(protectedResponse.body.error).toMatch(/session expired|authentication required/i);
    });

    it('should maintain session isolation between different users', async () => {
      // Create second user
      const user2 = {
        email: 'flow-test-session2@example.com',
        password: 'Session2Pass123!',
        phone: '+1234567891',
        fullName: 'Session Test User 2'
      };

      await pool.query("DELETE FROM users WHERE email = $1", [user2.email]);
      const passwordHash = await hashPassword(user2.password);
      await pool.query(
        'INSERT INTO users (email, password_hash, phone, full_name) VALUES ($1, $2, $3, $4)',
        [user2.email, passwordHash, user2.phone, user2.fullName]
      );

      // Login both users
      const login1 = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        });

      const login2 = await request(app)
        .post('/api/auth/login')
        .send({
          email: user2.email,
          password: user2.password
        });

      expect(login1.status).toBe(200);
      expect(login2.status).toBe(200);

      // Verify sessions are separate
      const user1Id = (await pool.query('SELECT id FROM users WHERE email = $1', [testUser.email])).rows[0].id;
      const user2Id = (await pool.query('SELECT id FROM users WHERE email = $1', [user2.email])).rows[0].id;

      const user1Sessions = await pool.query(
        'SELECT * FROM sessions WHERE user_id = $1 AND expires_at > NOW()',
        [user1Id]
      );

      const user2Sessions = await pool.query(
        'SELECT * FROM sessions WHERE user_id = $1 AND expires_at > NOW()',
        [user2Id]
      );

      expect(user1Sessions.rows.length).toBeGreaterThan(0);
      expect(user2Sessions.rows.length).toBeGreaterThan(0);

      // Verify token hashes are different
      expect(user1Sessions.rows[0].token_hash).not.toBe(user2Sessions.rows[0].token_hash);

      // Cleanup
      await pool.query("DELETE FROM sessions WHERE user_id = $1", [user2Id]);
      await pool.query("DELETE FROM users WHERE email = $1", [user2.email]);
    });
  });

  /**
   * Test Suite 4: JWT Token Expiration
   * Requirements: 2.7
   */
  describe('JWT Token Expiration', () => {
    it('should reject expired JWT tokens', async () => {
      // This test verifies that expired JWT tokens are rejected
      // In a real scenario, we would need to wait for token expiration (1 hour)
      // For testing purposes, we verify the middleware checks expiration
      
      const testUser = {
        email: 'flow-test-expiry@example.com',
        password: 'ExpiryPass123!',
        phone: '+1234567890',
        fullName: 'Expiry Test User'
      };

      // Register and login
      await request(app)
        .post('/api/auth/register')
        .send(testUser);

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        });

      expect(loginResponse.status).toBe(200);
      const cookies = loginResponse.headers['set-cookie'];

      // Verify token works initially
      const validResponse = await request(app)
        .get('/api/seats/lock/test-lock-id/status')
        .set('Cookie', cookies);

      expect(validResponse.status).not.toBe(401);

      // Manually expire the session to simulate token expiration
      const userResult = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [testUser.email]
      );
      const userId = userResult.rows[0].id;

      await pool.query(
        'UPDATE sessions SET expires_at = NOW() - INTERVAL \'1 hour\' WHERE user_id = $1',
        [userId]
      );

      // Try to access with expired session
      const expiredResponse = await request(app)
        .get('/api/seats/lock/test-lock-id/status')
        .set('Cookie', cookies);

      expect(expiredResponse.status).toBe(401);
      expect(expiredResponse.body.error).toMatch(/expired|authentication required/i);

      // Cleanup
      await pool.query("DELETE FROM sessions WHERE user_id = $1", [userId]);
      await pool.query("DELETE FROM users WHERE email = $1", [testUser.email]);
    });
  });
});
