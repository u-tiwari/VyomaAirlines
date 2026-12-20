import request from 'supertest';
import { pool } from '../../src/config/database';
import { hashPassword, generateToken } from '../../src/services/auth.service';
import app from '../../src/index';

describe('GET /api/auth/me - Get Current User', () => {
  const testUser = {
    email: 'test-me@example.com',
    password: 'TestPass123!',
    phone: '+1234567890',
    fullName: 'Test Me User'
  };

  let userId: string;
  let authToken: string;

  // Set up test user before tests
  beforeAll(async () => {
    const passwordHash = await hashPassword(testUser.password);
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, phone, full_name) 
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET password_hash = $2
       RETURNING id`,
      [testUser.email, passwordHash, testUser.phone, testUser.fullName]
    );
    
    userId = result.rows[0].id;

    // Generate auth token
    authToken = generateToken({
      userId,
      email: testUser.email,
      role: 'user'
    });

    // Create session
    const crypto = require('crypto');
    const tokenHash = crypto.createHash('sha256').update(authToken).digest('hex');
    const expiresAt = new Date(Date.now() + 3600000); // 1 hour

    await pool.query(
      'INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [userId, tokenHash, expiresAt]
    );
  });

  // Clean up test data after tests
  afterAll(async () => {
    await pool.query("DELETE FROM sessions WHERE user_id = $1", [userId]);
    await pool.query("DELETE FROM users WHERE email = $1", [testUser.email]);
    await pool.end();
  });

  describe('Authentication Required', () => {
    it('should return 401 when no auth token is provided', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .expect(401);

      expect(response.body.error).toBe('Authentication required');
    });

    it('should return 401 when invalid token is provided', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Cookie', ['auth_token=invalid-token'])
        .expect(401);

      expect(response.body.error).toBeDefined();
    });
  });

  describe('Successful User Retrieval', () => {
    it('should return current user data when authenticated', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Cookie', [`auth_token=${authToken}`])
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.user).toBeDefined();
      expect(response.body.user.id).toBe(userId);
      expect(response.body.user.email).toBe(testUser.email);
      expect(response.body.user.phone).toBe(testUser.phone);
      expect(response.body.user.fullName).toBe(testUser.fullName);
    });

    it('should not include sensitive data like password hash', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Cookie', [`auth_token=${authToken}`])
        .expect(200);

      expect(response.body.user.password_hash).toBeUndefined();
      expect(response.body.user.passwordHash).toBeUndefined();
    });
  });

  describe('Integration with Login Flow', () => {
    it('should work with token from login endpoint', async () => {
      // First login
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        })
        .expect(200);

      expect(loginResponse.body.success).toBe(true);

      // Extract cookie from login response
      const cookies = loginResponse.headers['set-cookie'];
      expect(cookies).toBeDefined();

      // Use the cookie to access /me endpoint
      const meResponse = await request(app)
        .get('/api/auth/me')
        .set('Cookie', cookies)
        .expect(200);

      expect(meResponse.body.success).toBe(true);
      expect(meResponse.body.user.email).toBe(testUser.email);
      expect(meResponse.body.user.phone).toBe(testUser.phone);
    });
  });
});
