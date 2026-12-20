/**
 * Integration tests for GET /api/flights/:id/seats endpoint
 * Requirements: 4.4, 7.1
 */

import request from 'supertest';
import app from '../../src/index';
import { pool } from '../../src/config/database';

describe('GET /api/flights/:id/seats', () => {
  let authToken: string;
  let testFlightId: string;

  beforeAll(async () => {
    // Register and login a test user
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: `seats-test-${Date.now()}@example.com`,
        password: 'Test123!@#',
        firstName: 'Seats',
        lastName: 'Test',
        phoneNumber: '+1234567890',
      });

    authToken = registerResponse.body.token;

    // Get a test flight ID
    const flightResult = await pool.query(
      "SELECT id FROM flights WHERE status = 'scheduled' LIMIT 1"
    );
    testFlightId = flightResult.rows[0]?.id;
  });

  afterAll(async () => {
    await pool.end();
  });

  it('should return 401 without authentication', async () => {
    const response = await request(app)
      .get(`/api/flights/${testFlightId}/seats`);

    expect(response.status).toBe(401);
  });

  it('should return 404 for non-existent flight', async () => {
    const response = await request(app)
      .get('/api/flights/00000000-0000-0000-0000-000000000000/seats')
      .set('Authorization', `Bearer ${authToken}`);

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.error.type).toBe('NOT_FOUND_ERROR');
  });

  it('should return seat availability and layout for valid flight', async () => {
    const response = await request(app)
      .get(`/api/flights/${testFlightId}/seats`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.seats).toBeDefined();
    expect(Array.isArray(response.body.seats)).toBe(true);
    expect(response.body.layout).toBeDefined();
    expect(response.body.layout.rows).toBeDefined();
    expect(response.body.layout.columns).toBeDefined();
    expect(response.body.layout.aisles).toBeDefined();
  });

  it('should return seats with correct structure', async () => {
    const response = await request(app)
      .get(`/api/flights/${testFlightId}/seats`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(response.status).toBe(200);
    
    if (response.body.seats.length > 0) {
      const seat = response.body.seats[0];
      expect(seat).toHaveProperty('id');
      expect(seat).toHaveProperty('seatNumber');
      expect(seat).toHaveProperty('class');
      expect(seat).toHaveProperty('status');
      expect(['available', 'booked', 'locked']).toContain(seat.status);
      expect(['economy', 'business', 'first']).toContain(seat.class);
    }
  });

  it('should return valid layout structure', async () => {
    const response = await request(app)
      .get(`/api/flights/${testFlightId}/seats`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(response.status).toBe(200);
    
    const { layout } = response.body;
    expect(typeof layout.rows).toBe('number');
    expect(layout.rows).toBeGreaterThan(0);
    expect(Array.isArray(layout.columns)).toBe(true);
    expect(layout.columns.length).toBeGreaterThan(0);
    expect(Array.isArray(layout.aisles)).toBe(true);
  });

  it('should mark locked seats correctly', async () => {
    // First, lock a seat
    const seatsResponse = await request(app)
      .get(`/api/flights/${testFlightId}/seats`)
      .set('Authorization', `Bearer ${authToken}`);

    const availableSeat = seatsResponse.body.seats.find(
      (s: any) => s.status === 'available'
    );

    if (availableSeat) {
      // Lock the seat
      await request(app)
        .post('/api/seats/lock')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          seatId: availableSeat.id,
          flightId: testFlightId,
        });

      // Get seats again and verify the seat is marked as locked
      const updatedResponse = await request(app)
        .get(`/api/flights/${testFlightId}/seats`)
        .set('Authorization', `Bearer ${authToken}`);

      const lockedSeat = updatedResponse.body.seats.find(
        (s: any) => s.id === availableSeat.id
      );

      expect(lockedSeat.status).toBe('locked');
      expect(lockedSeat.lockedUntil).toBeDefined();
    }
  });
});
