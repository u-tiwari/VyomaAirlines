import { pool } from '../../src/config/database';
import * as bookingService from '../../src/services/booking.service';
import * as seatLockService from '../../src/services/seatLock.service';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import ticketsRouter from '../../src/routes/tickets.routes';
import jwt from 'jsonwebtoken';
import { jwtConfig } from '../../src/config/jwt';
import crypto from 'crypto';

/**
 * Integration tests for ticket generation endpoint
 * Requirements: 12.1, 12.2, 13.3, 13.4
 */

describe('Tickets API', () => {
  let app: express.Application;
  let testUserId: string;
  let testFlightId: string;
  let testSeatId: string;
  let testBookingId: string;
  let testTicketId: string;
  let authToken: string;

  beforeAll(async () => {
    // Set up Express app for testing
    app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use('/api/tickets', ticketsRouter);

    // Create test user
    const userResult = await pool.query(
      `INSERT INTO users (email, password_hash, phone, full_name)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ['ticket-test@example.com', 'hashedpassword', '+1234567890', 'Ticket Test User']
    );
    testUserId = userResult.rows[0].id;

    // Create JWT token for authentication
    authToken = jwt.sign(
      { userId: testUserId, email: 'ticket-test@example.com', role: 'user' },
      jwtConfig.secret,
      { expiresIn: '1h' }
    );

    // Create session record
    const tokenHash = crypto.createHash('sha256').update(authToken).digest('hex');
    await pool.query(
      `INSERT INTO sessions (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '1 hour')`,
      [testUserId, tokenHash]
    );

    // Create test flight
    const flightResult = await pool.query(
      `INSERT INTO flights (airline_name, flight_number, origin, destination, departure_time, arrival_time, base_price, aircraft_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        'Air India',
        'AI303',
        'DEL',
        'BOM',
        new Date(Date.now() + 24 * 60 * 60 * 1000),
        new Date(Date.now() + 28 * 60 * 60 * 1000),
        6000.00,
        'Airbus A320',
      ]
    );
    testFlightId = flightResult.rows[0].id;

    // Create test seat
    const seatResult = await pool.query(
      `INSERT INTO seats (flight_id, seat_number, seat_class, status)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [testFlightId, '18B', 'business', 'available']
    );
    testSeatId = seatResult.rows[0].id;

    // Create a booking
    const lockResult = await seatLockService.lockSeat(testUserId, testSeatId, testFlightId);
    
    const bookingData: bookingService.BookingRequest = {
      lockId: lockResult.lockId,
      seatId: testSeatId,
      flightId: testFlightId,
      passengerName: 'Jane Smith',
      passengerAge: 28,
      passengerGender: 'female',
      passengerPassport: 'CD9876543',
      passengerEmail: 'jane.smith@example.com',
      passengerPhone: '+9876543210',
      paymentDetails: {
        cardNumber: '4532015112830366',
        cvv: '456',
        expiryDate: '06/27',
        cardholderName: 'Jane Smith',
        paymentMethod: 'credit_card',
      },
    };

    const bookingResult = await bookingService.createBooking(testUserId, bookingData);
    testBookingId = bookingResult.bookingId;
    testTicketId = bookingResult.ticketId;
  });

  afterAll(async () => {
    // Clean up test data
    await pool.query('DELETE FROM bookings WHERE user_id = $1', [testUserId]);
    await pool.query('DELETE FROM payments WHERE user_id = $1', [testUserId]);
    await pool.query('DELETE FROM sessions WHERE user_id = $1', [testUserId]);
    await pool.query('DELETE FROM seats WHERE id = $1', [testSeatId]);
    await pool.query('DELETE FROM flights WHERE id = $1', [testFlightId]);
    await pool.query('DELETE FROM users WHERE id = $1', [testUserId]);
    await pool.end();
  });

  describe('GET /api/tickets/:bookingId', () => {
    it('should return ticket with QR code for valid booking', async () => {
      const response = await request(app)
        .get(`/api/tickets/${testBookingId}`)
        .set('Cookie', [`${jwtConfig.cookieName}=${authToken}`])
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.ticket).toBeDefined();
      
      const ticket = response.body.ticket;
      
      // Verify ticket structure
      expect(ticket.ticketId).toBe(testTicketId);
      expect(ticket.bookingId).toBe(testBookingId);
      expect(ticket.qrCode).toBeDefined();
      expect(ticket.qrCode).toMatch(/^data:image\/png;base64,/);
      
      // Verify passenger details
      expect(ticket.passenger).toBeDefined();
      expect(ticket.passenger.name).toBe('Jane Smith');
      expect(ticket.passenger.age).toBe(28);
      expect(ticket.passenger.gender).toBe('female');
      expect(ticket.passenger.passport).toBe('CD9876543');
      expect(ticket.passenger.email).toBe('jane.smith@example.com');
      expect(ticket.passenger.phone).toBe('+9876543210');
      
      // Verify flight details
      expect(ticket.flight).toBeDefined();
      expect(ticket.flight.airlineName).toBe('Air India');
      expect(ticket.flight.flightNumber).toBe('AI303');
      expect(ticket.flight.origin).toBe('DEL');
      expect(ticket.flight.destination).toBe('BOM');
      expect(ticket.flight.aircraftType).toBe('Airbus A320');
      expect(ticket.flight.departureTime).toBeDefined();
      expect(ticket.flight.arrivalTime).toBeDefined();
      
      // Verify seat details
      expect(ticket.seat).toBeDefined();
      expect(ticket.seat.seatNumber).toBe('18B');
      expect(ticket.seat.seatClass).toBe('business');
      
      // Verify payment details
      expect(ticket.payment).toBeDefined();
      expect(ticket.payment.amount).toBe(15000); // business class = 6000 * 2.5
      expect(ticket.payment.transactionId).toBeDefined();
      
      // Verify booking date
      expect(ticket.bookingDate).toBeDefined();
    });

    it('should return 404 for non-existent booking', async () => {
      const fakeBookingId = '00000000-0000-0000-0000-000000000000';
      
      const response = await request(app)
        .get(`/api/tickets/${fakeBookingId}`)
        .set('Cookie', [`${jwtConfig.cookieName}=${authToken}`])
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Booking not found');
    });

    it('should return 400 for invalid booking ID format', async () => {
      const invalidBookingId = 'invalid-id-format';
      
      const response = await request(app)
        .get(`/api/tickets/${invalidBookingId}`)
        .set('Cookie', [`${jwtConfig.cookieName}=${authToken}`])
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid booking ID format');
    });

    it('should return 403 when accessing another user\'s booking', async () => {
      // Create another user
      const otherUserResult = await pool.query(
        `INSERT INTO users (email, password_hash, phone, full_name)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        ['other-ticket-user@example.com', 'hashedpassword', '+9999999999', 'Other User']
      );
      const otherUserId = otherUserResult.rows[0].id;

      // Create JWT token for other user
      const otherAuthToken = jwt.sign(
        { userId: otherUserId, email: 'other-ticket-user@example.com', role: 'user' },
        jwtConfig.secret,
        { expiresIn: '1h' }
      );

      // Create session for other user
      const otherTokenHash = crypto.createHash('sha256').update(otherAuthToken).digest('hex');
      await pool.query(
        `INSERT INTO sessions (user_id, token_hash, expires_at)
         VALUES ($1, $2, NOW() + INTERVAL '1 hour')`,
        [otherUserId, otherTokenHash]
      );

      // Try to access testUser's booking with otherUser's token
      const response = await request(app)
        .get(`/api/tickets/${testBookingId}`)
        .set('Cookie', [`${jwtConfig.cookieName}=${otherAuthToken}`])
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Forbidden: Booking belongs to another user');

      // Clean up
      await pool.query('DELETE FROM sessions WHERE user_id = $1', [otherUserId]);
      await pool.query('DELETE FROM users WHERE id = $1', [otherUserId]);
    });

    it('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .get(`/api/tickets/${testBookingId}`)
        .expect(401);

      expect(response.body.error).toBe('Authentication required');
    });
  });
});
