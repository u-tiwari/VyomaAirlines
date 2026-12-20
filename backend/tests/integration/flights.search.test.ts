import request from 'supertest';
import app from '../../src/index';
import { pool } from '../../src/config/database';

describe('Flight Search Endpoint', () => {
  afterAll(async () => {
    await pool.end();
  });

  describe('GET /api/flights/search', () => {
    it('should return 400 when required parameters are missing', async () => {
      const response = await request(app)
        .get('/api/flights/search')
        .query({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.type).toBe('VALIDATION_ERROR');
    });

    it('should return 400 when passenger count is invalid', async () => {
      const response = await request(app)
        .get('/api/flights/search')
        .query({
          origin: 'DEL',
          destination: 'BOM',
          departureDate: '2025-12-31',
          passengers: '10',
          class: 'economy',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('between 1 and 9');
    });

    it('should return 400 when travel class is invalid', async () => {
      const response = await request(app)
        .get('/api/flights/search')
        .query({
          origin: 'DEL',
          destination: 'BOM',
          departureDate: '2025-12-31',
          passengers: '2',
          class: 'premium',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('Invalid travel class');
    });

    it('should return 400 when departure date is in the past', async () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);
      const pastDateStr = pastDate.toISOString().split('T')[0];

      const response = await request(app)
        .get('/api/flights/search')
        .query({
          origin: 'DEL',
          destination: 'BOM',
          departureDate: pastDateStr,
          passengers: '2',
          class: 'economy',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('cannot be in the past');
    });

    it('should return 400 when return date is before departure date', async () => {
      const departureDate = new Date();
      departureDate.setDate(departureDate.getDate() + 10);
      const returnDate = new Date();
      returnDate.setDate(returnDate.getDate() + 5);

      const response = await request(app)
        .get('/api/flights/search')
        .query({
          origin: 'DEL',
          destination: 'BOM',
          departureDate: departureDate.toISOString().split('T')[0],
          returnDate: returnDate.toISOString().split('T')[0],
          passengers: '2',
          class: 'economy',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('must be after departure date');
    });

    it('should return 200 with empty flights array when no flights match', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const response = await request(app)
        .get('/api/flights/search')
        .query({
          origin: 'NONEXISTENT',
          destination: 'NOWHERE',
          departureDate: futureDate.toISOString().split('T')[0],
          passengers: '2',
          class: 'economy',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.flights).toEqual([]);
    });

    it('should return 200 with flights array when flights are found', async () => {
      // Use a date that matches seed data
      const response = await request(app)
        .get('/api/flights/search')
        .query({
          origin: 'Delhi (DEL)',
          destination: 'Mumbai (BOM)',
          departureDate: '2025-02-15',
          passengers: '2',
          class: 'economy',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.flights)).toBe(true);
      
      if (response.body.flights.length > 0) {
        const flight = response.body.flights[0];
        expect(flight).toHaveProperty('id');
        expect(flight).toHaveProperty('airlineName');
        expect(flight).toHaveProperty('flightNumber');
        expect(flight).toHaveProperty('origin');
        expect(flight).toHaveProperty('destination');
        expect(flight).toHaveProperty('departureTime');
        expect(flight).toHaveProperty('arrivalTime');
        expect(flight).toHaveProperty('duration');
        expect(flight).toHaveProperty('price');
        expect(flight).toHaveProperty('availableSeats');
        expect(flight.availableSeats).toBeGreaterThan(0);
      }
    });
  });
});
