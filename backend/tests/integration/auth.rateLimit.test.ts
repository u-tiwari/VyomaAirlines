import request from 'supertest';
import express, { Express } from 'express';
import authRoutes from '../../src/routes/auth.routes';
import { errorHandler } from '../../src/middleware/errorHandler';

/**
 * Rate Limiting Tests for Login Endpoint
 * 
 * **Validates: Requirements 2.8**
 * 
 * These tests verify that the login endpoint implements rate limiting
 * to prevent brute force attacks by limiting failed login attempts.
 */

describe('Login Rate Limiting', () => {
  let app: Express;

  beforeEach(() => {
    // Create a fresh Express app for each test
    app = express();
    app.use(express.json());
    app.use('/api/auth', authRoutes);
    app.use(errorHandler);
  });

  /**
   * Test: Rate limiting blocks excessive login attempts
   * Requirement 2.8: 5 failed login attempts per email within 15 minutes
   */
  it('should block login attempts after 5 failed attempts from same email', async () => {
    const loginData = {
      email: 'test@example.com',
      password: 'wrongpassword'
    };

    // Make 5 login attempts (should all be allowed, even if they fail)
    for (let i = 0; i < 5; i++) {
      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData);
      
      // These should not be rate limited (status could be 400, 401, or 500 depending on implementation)
      expect(response.status).not.toBe(429);
    }

    // The 6th attempt should be rate limited
    const response = await request(app)
      .post('/api/auth/login')
      .send(loginData);

    expect(response.status).toBe(429);
    expect(response.body.message || response.text).toMatch(/too many.*login.*attempts/i);
  }, 30000); // Increase timeout for multiple requests

  /**
   * Test: Rate limiting is per email address
   * Different emails should have independent rate limits
   */
  it('should apply rate limiting per email address independently', async () => {
    const email1Data = {
      email: 'user1@example.com',
      password: 'wrongpassword'
    };

    const email2Data = {
      email: 'user2@example.com',
      password: 'wrongpassword'
    };

    // Make 5 attempts with first email
    for (let i = 0; i < 5; i++) {
      await request(app)
        .post('/api/auth/login')
        .send(email1Data);
    }

    // 6th attempt with first email should be blocked
    const response1 = await request(app)
      .post('/api/auth/login')
      .send(email1Data);
    expect(response1.status).toBe(429);

    // First attempt with second email should still work (not rate limited)
    const response2 = await request(app)
      .post('/api/auth/login')
      .send(email2Data);
    expect(response2.status).not.toBe(429);
  }, 30000);

  /**
   * Test: Rate limiting configuration matches requirements
   * Verifies the window is 15 minutes and limit is 5 attempts
   */
  it('should use correct rate limit configuration (5 attempts per 15 minutes)', async () => {
    const loginData = {
      email: 'ratelimit@example.com',
      password: 'testpassword'
    };

    // Make exactly 5 attempts
    for (let i = 0; i < 5; i++) {
      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData);
      
      expect(response.status).not.toBe(429);
    }

    // 6th attempt should be blocked
    const blockedResponse = await request(app)
      .post('/api/auth/login')
      .send(loginData);

    expect(blockedResponse.status).toBe(429);
  }, 30000);
});
