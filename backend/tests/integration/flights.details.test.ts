import request from 'supertest';
import app from '../../src/index';
import { pool } from '../../src/config/database';
import jwt from 'jsonwebtoken';
import { jwtConfig } from '../../src/config/jwt';
import crypto from 'crypto';

describe('Flight Details Endpoint', () => {
  let authToken: string;
  let userId: string;
  let testFlightId: string;

  beforeAll(async () => {
    // Create a test user
    const userResult = await pool.query(
      `INSERT INTO users (email, password_hash, phone, full_name)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ['testuser@example.com', 'hashedpassword', '+1234567890', 'Test User']
    );
    userId = userResult.rows[0].id;

    // Generate JWT token
    authToken = jwt.sign(
      { userId, email: 'testuser@example.com', role: 'user' },
      jwtConfig.secret,
      { expiresIn: '1h' }
    );

    // Create session
    const tokenHash = crypto.createHash('sha256').update(authToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await pool.query(
      `INSERT INTO sessions (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, tokenHash, expiresAt]
    );

    // Get a test flight ID from the database
    const flightResult = await pool.query(
      `SELECT id FROM flights LIMIT 1`
    );
    if (flightResult.rows.length > 0) {
      testFlightId = flightResult.rows[0].id;
    }
  });

  afterAll(async () => {
    // Clean up test data
    await pool.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
    await pool.query('DELETE FROM users WHERE id = $1', [userId]);
    await pool.end();
  });

  describe('GET /api/flights/:id', () => {
    it('should return 401 when no authentication token is provided', async () => {
      const response = await request(app)
        .get(`/api/flights/${testFlightId}`);

      expect(response.status).toBe(401);
      expect(response.body.error).toBeDefined();
    });

    it('should return 404 when flight does not exist', async () => {
      const nonExistentId = '00000000-0000-0000-0000-000000000000';
      
      const response = await request(app)
        .get(`/api/flights/${nonExistentId}`)
        .set('Cookie', [`${jwtConfig.cookieName}=${authToken}`]);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.type).toBe('NOT_FOUND_ERROR');
    });

    it('should return 200 with detailed flight information when flight exists', async () => {
      if (!testFlightId) {
        console.log('No test flight available, skipping test');
        return;
      }

      const response = await request(app)
        .get(`/api/flights/${testFlightId}`)
        .set('Cookie', [`${jwtConfig.cookieName}=${authToken}`]);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.flight).toBeDefined();

      const flight = response.body.flight;
      
      // Verify all required fields are present
      expect(flight).toHaveProperty('id');
      expect(flight).toHaveProperty('airlineName');
      expect(flight).toHaveProperty('flightNumber');
      expect(flight).toHaveProperty('origin');
      expect(flight).toHaveProperty('destination');
      expect(flight).toHaveProperty('departureTime');
      expect(flight).toHaveProperty('arrivalTime');
      expect(flight).toHaveProperty('duration');
      expect(flight).toHaveProperty('basePrice');
      expect(flight).toHaveProperty('aircraftType');
      expect(flight).toHaveProperty('status');
      expect(flight).toHaveProperty('pricing');

      // Verify duration format
      expect(flight.duration).toMatch(/^\d+h \d+m$/);

      // Verify pricing information for all classes
      expect(flight.pricing).toHaveProperty('economy');
      expect(flight.pricing).toHaveProperty('business');
      expect(flight.pricing).toHaveProperty('first');

      // Verify pricing structure for each class
      ['economy', 'business', 'first'].forEach((seatClass) => {
        expect(flight.pricing[seatClass]).toHaveProperty('price');
        expect(flight.pricing[seatClass]).toHaveProperty('availableSeats');
        expect(typeof flight.pricing[seatClass].price).toBe('number');
        expect(typeof flight.pricing[seatClass].availableSeats).toBe('number');
        expect(flight.pricing[seatClass].price).toBeGreaterThan(0);
        expect(flight.pricing[seatClass].availableSeats).toBeGreaterThanOrEqual(0);
      });

      // Verify pricing hierarchy (first > business > economy)
      expect(flight.pricing.first.price).toBeGreaterThan(flight.pricing.business.price);
      expect(flight.pricing.business.price).toBeGreaterThan(flight.pricing.economy.price);
    });

    it('should include demand-based pricing adjustments', async () => {
      if (!testFlightId) {
        console.log('No test flight available, skipping test');
        return;
      }

      const response = await request(app)
        .get(`/api/flights/${testFlightId}`)
        .set('Cookie', [`${jwtConfig.cookieName}=${authToken}`]);

      expect(response.status).toBe(200);
      
      const flight = response.body.flight;
      const basePrice = parseFloat(flight.basePrice);

      // Economy class should be close to base price (with class multiplier of 1.0)
      // But may vary based on demand
      expect(flight.pricing.economy.price).toBeGreaterThanOrEqual(basePrice * 0.9);
      expect(flight.pricing.economy.price).toBeLessThanOrEqual(basePrice * 1.6);

      // Business class should be approximately 2.5x base price
      expect(flight.pricing.business.price).toBeGreaterThanOrEqual(basePrice * 2.0);
      expect(flight.pricing.business.price).toBeLessThanOrEqual(basePrice * 4.0);

      // First class should be approximately 4.0x base price
      expect(flight.pricing.first.price).toBeGreaterThanOrEqual(basePrice * 3.5);
      expect(flight.pricing.first.price).toBeLessThanOrEqual(basePrice * 6.5);
    });
  });
});
