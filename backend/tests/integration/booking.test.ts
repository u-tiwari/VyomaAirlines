import { pool } from '../../src/config/database';
import * as bookingService from '../../src/services/booking.service';
import * as seatLockService from '../../src/services/seatLock.service';

/**
 * Integration tests for booking creation
 * Requirements: 9.1-9.8, 10.1-10.10, 11.1-11.5, 8.4
 */

describe('Booking Service', () => {
  let testUserId: string;
  let testFlightId: string;
  let testSeatId: string;
  let testLockId: string;

  beforeAll(async () => {
    // Create test user
    const userResult = await pool.query(
      `INSERT INTO users (email, password_hash, phone, full_name)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ['booking-test@example.com', 'hashedpassword', '+1234567890', 'Booking Test User']
    );
    testUserId = userResult.rows[0].id;

    // Create test flight
    const flightResult = await pool.query(
      `INSERT INTO flights (airline_name, flight_number, origin, destination, departure_time, arrival_time, base_price, aircraft_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        'Air India',
        'AI202',
        'DEL',
        'BLR',
        new Date(Date.now() + 24 * 60 * 60 * 1000),
        new Date(Date.now() + 28 * 60 * 60 * 1000),
        5000.00,
        'Boeing 737',
      ]
    );
    testFlightId = flightResult.rows[0].id;

    // Create test seat
    const seatResult = await pool.query(
      `INSERT INTO seats (flight_id, seat_number, seat_class, status)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [testFlightId, '15C', 'economy', 'available']
    );
    testSeatId = seatResult.rows[0].id;
  });

  afterAll(async () => {
    // Clean up test data
    await pool.query('DELETE FROM bookings WHERE user_id = $1', [testUserId]);
    await pool.query('DELETE FROM payments WHERE user_id = $1', [testUserId]);
    await pool.query('DELETE FROM seat_locks WHERE user_id = $1', [testUserId]);
    await pool.query('DELETE FROM seats WHERE id = $1', [testSeatId]);
    await pool.query('DELETE FROM flights WHERE id = $1', [testFlightId]);
    await pool.query('DELETE FROM users WHERE id = $1', [testUserId]);
    await pool.end();
  });

  beforeEach(async () => {
    // Lock the seat before each test
    const lockResult = await seatLockService.lockSeat(testUserId, testSeatId, testFlightId);
    testLockId = lockResult.lockId;
  });

  afterEach(async () => {
    // Clean up after each test
    await pool.query('DELETE FROM bookings WHERE user_id = $1', [testUserId]);
    await pool.query('DELETE FROM payments WHERE user_id = $1', [testUserId]);
    await pool.query('DELETE FROM seat_locks WHERE user_id = $1', [testUserId]);
    await pool.query('UPDATE seats SET status = $1 WHERE id = $2', ['available', testSeatId]);
  });

  describe('createBooking', () => {
    it('should successfully create a booking with valid data', async () => {
      const bookingData: bookingService.BookingRequest = {
        lockId: testLockId,
        seatId: testSeatId,
        flightId: testFlightId,
        passengerName: 'John Doe',
        passengerAge: 30,
        passengerGender: 'male',
        passengerPassport: 'AB1234567',
        passengerEmail: 'john.doe@example.com',
        passengerPhone: '+1234567890',
        paymentDetails: {
          cardNumber: '4532015112830366', // Valid test card
          cvv: '123',
          expiryDate: '12/28', // Future date
          cardholderName: 'John Doe',
          paymentMethod: 'credit_card',
        },
      };

      const result = await bookingService.createBooking(testUserId, bookingData);

      expect(result.success).toBe(true);
      expect(result.bookingId).toBeDefined();
      expect(result.ticketId).toBeDefined();
      expect(result.transactionId).toBeDefined();
      expect(result.message).toBe('Booking created successfully');

      // Verify booking record created
      const bookingCheck = await pool.query(
        'SELECT * FROM bookings WHERE id = $1',
        [result.bookingId]
      );
      expect(bookingCheck.rows.length).toBe(1);
      expect(bookingCheck.rows[0].user_id).toBe(testUserId);
      expect(bookingCheck.rows[0].passenger_name).toBe('John Doe');

      // Verify payment record created and completed
      const paymentCheck = await pool.query(
        'SELECT * FROM payments WHERE transaction_id = $1',
        [result.transactionId]
      );
      expect(paymentCheck.rows.length).toBe(1);
      expect(paymentCheck.rows[0].status).toBe('completed');
      expect(parseFloat(paymentCheck.rows[0].amount)).toBe(5000.00); // economy class

      // Verify seat status changed to booked
      const seatCheck = await pool.query('SELECT status FROM seats WHERE id = $1', [testSeatId]);
      expect(seatCheck.rows[0].status).toBe('booked');

      // Verify seat lock deleted
      const lockCheck = await pool.query('SELECT * FROM seat_locks WHERE id = $1', [testLockId]);
      expect(lockCheck.rows.length).toBe(0);
    });

    it('should reject booking with expired seat lock', async () => {
      // Delete the lock to simulate expiration
      await pool.query('DELETE FROM seat_locks WHERE id = $1', [testLockId]);

      const bookingData: bookingService.BookingRequest = {
        lockId: testLockId,
        seatId: testSeatId,
        flightId: testFlightId,
        passengerName: 'Jane Doe',
        passengerAge: 25,
        passengerGender: 'female',
        passengerPassport: 'CD7890123',
        passengerEmail: 'jane.doe@example.com',
        passengerPhone: '+9876543210',
        paymentDetails: {
          cardNumber: '4532015112830366',
          cvv: '123',
          expiryDate: '12/28',
          cardholderName: 'Jane Doe',
          paymentMethod: 'credit_card',
        },
      };

      await expect(
        bookingService.createBooking(testUserId, bookingData)
      ).rejects.toThrow('Seat lock expired or invalid');
    });

    it('should reject booking with invalid payment details', async () => {
      const bookingData: bookingService.BookingRequest = {
        lockId: testLockId,
        seatId: testSeatId,
        flightId: testFlightId,
        passengerName: 'Bob Smith',
        passengerAge: 35,
        passengerGender: 'male',
        passengerPassport: 'EF4567890',
        passengerEmail: 'bob.smith@example.com',
        passengerPhone: '+1122334455',
        paymentDetails: {
          cardNumber: '1234567890123456', // Invalid card number
          cvv: '123',
          expiryDate: '12/28',
          cardholderName: 'Bob Smith',
          paymentMethod: 'credit_card',
        },
      };

      await expect(
        bookingService.createBooking(testUserId, bookingData)
      ).rejects.toThrow(/Payment processing failed/);

      // Verify no booking created
      const bookingCheck = await pool.query(
        'SELECT * FROM bookings WHERE user_id = $1',
        [testUserId]
      );
      expect(bookingCheck.rows.length).toBe(0);

      // Verify seat still locked (transaction rolled back)
      const seatCheck = await pool.query('SELECT status FROM seats WHERE id = $1', [testSeatId]);
      expect(seatCheck.rows[0].status).toBe('locked');
    });

    it('should reject booking with invalid passenger age', async () => {
      const bookingData: bookingService.BookingRequest = {
        lockId: testLockId,
        seatId: testSeatId,
        flightId: testFlightId,
        passengerName: 'Invalid Age',
        passengerAge: 150, // Invalid age
        passengerGender: 'male',
        passengerPassport: 'GH1234567',
        passengerEmail: 'invalid@example.com',
        passengerPhone: '+1234567890',
        paymentDetails: {
          cardNumber: '4532015112830366',
          cvv: '123',
          expiryDate: '12/28',
          cardholderName: 'Invalid Age',
          paymentMethod: 'credit_card',
        },
      };

      await expect(
        bookingService.createBooking(testUserId, bookingData)
      ).rejects.toThrow('Invalid passenger age');
    });

    it('should rollback transaction on payment failure', async () => {
      const bookingData: bookingService.BookingRequest = {
        lockId: testLockId,
        seatId: testSeatId,
        flightId: testFlightId,
        passengerName: 'Payment Fail',
        passengerAge: 28,
        passengerGender: 'female',
        passengerPassport: 'IJ7890123',
        passengerEmail: 'fail@example.com',
        passengerPhone: '+9876543210',
        paymentDetails: {
          cardNumber: '1111111111111111', // Invalid card (fails Luhn)
          cvv: '123',
          expiryDate: '12/28',
          cardholderName: 'Payment Fail',
          paymentMethod: 'credit_card',
        },
      };

      await expect(
        bookingService.createBooking(testUserId, bookingData)
      ).rejects.toThrow();

      // Verify no booking created
      const bookingCheck = await pool.query(
        'SELECT * FROM bookings WHERE user_id = $1',
        [testUserId]
      );
      expect(bookingCheck.rows.length).toBe(0);

      // Verify seat lock still exists (transaction rolled back)
      const lockCheck = await pool.query('SELECT * FROM seat_locks WHERE id = $1', [testLockId]);
      expect(lockCheck.rows.length).toBe(1);

      // Verify seat still locked
      const seatCheck = await pool.query('SELECT status FROM seats WHERE id = $1', [testSeatId]);
      expect(seatCheck.rows[0].status).toBe('locked');
    });
  });

  describe('getUserBookings', () => {
    it('should retrieve all bookings for a user sorted by departure date', async () => {
      // Create a successful booking first
      const bookingData: bookingService.BookingRequest = {
        lockId: testLockId,
        seatId: testSeatId,
        flightId: testFlightId,
        passengerName: 'John Doe',
        passengerAge: 30,
        passengerGender: 'male',
        passengerPassport: 'AB1234567',
        passengerEmail: 'john.doe@example.com',
        passengerPhone: '+1234567890',
        paymentDetails: {
          cardNumber: '4532015112830366',
          cvv: '123',
          expiryDate: '12/28',
          cardholderName: 'John Doe',
          paymentMethod: 'credit_card',
        },
      };

      const bookingResult = await bookingService.createBooking(testUserId, bookingData);

      // Now retrieve bookings
      const bookings = await bookingService.getUserBookings(testUserId);

      expect(bookings).toBeDefined();
      expect(Array.isArray(bookings)).toBe(true);
      expect(bookings.length).toBeGreaterThan(0);

      // Verify booking structure
      const booking = bookings[0];
      expect(booking.id).toBe(bookingResult.bookingId);
      expect(booking.ticketId).toBe(bookingResult.ticketId);
      expect(booking.flight).toBeDefined();
      expect(booking.flight.airlineName).toBe('Air India');
      expect(booking.flight.flightNumber).toBe('AI202');
      expect(booking.seat).toBeDefined();
      expect(booking.seat.seatNumber).toBe('15C');
      expect(booking.seat.seatClass).toBe('economy');
      expect(booking.passenger).toBeDefined();
      expect(booking.passenger.name).toBe('John Doe');
      expect(booking.passenger.age).toBe(30);
      expect(booking.payment).toBeDefined();
      expect(booking.payment.amount).toBe(5000);
      expect(booking.payment.transactionId).toBe(bookingResult.transactionId);
      expect(booking.payment.status).toBe('completed');
    });

    it('should return empty array for user with no bookings', async () => {
      // Create a new user with no bookings
      const newUserResult = await pool.query(
        `INSERT INTO users (email, password_hash, phone, full_name)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        ['nobookings@example.com', 'hashedpassword', '+1234567890', 'No Bookings User']
      );
      const newUserId = newUserResult.rows[0].id;

      const bookings = await bookingService.getUserBookings(newUserId);

      expect(bookings).toBeDefined();
      expect(Array.isArray(bookings)).toBe(true);
      expect(bookings.length).toBe(0);

      // Clean up
      await pool.query('DELETE FROM users WHERE id = $1', [newUserId]);
    });
  });

  describe('getBookingById', () => {
    it('should retrieve single booking details with valid ID and ownership', async () => {
      // Create a successful booking first
      const bookingData: bookingService.BookingRequest = {
        lockId: testLockId,
        seatId: testSeatId,
        flightId: testFlightId,
        passengerName: 'John Doe',
        passengerAge: 30,
        passengerGender: 'male',
        passengerPassport: 'AB1234567',
        passengerEmail: 'john.doe@example.com',
        passengerPhone: '+1234567890',
        paymentDetails: {
          cardNumber: '4532015112830366',
          cvv: '123',
          expiryDate: '12/28',
          cardholderName: 'John Doe',
          paymentMethod: 'credit_card',
        },
      };

      const bookingResult = await bookingService.createBooking(testUserId, bookingData);

      // Now retrieve single booking
      const booking = await bookingService.getBookingById(bookingResult.bookingId, testUserId);

      expect(booking).toBeDefined();
      expect(booking.id).toBe(bookingResult.bookingId);
      expect(booking.ticketId).toBe(bookingResult.ticketId);
      expect(booking.flight).toBeDefined();
      expect(booking.flight.airlineName).toBe('Air India');
      expect(booking.flight.flightNumber).toBe('AI202');
      expect(booking.flight.aircraftType).toBe('Boeing 737');
      expect(booking.seat).toBeDefined();
      expect(booking.seat.seatNumber).toBe('15C');
      expect(booking.seat.seatClass).toBe('economy');
      expect(booking.passenger).toBeDefined();
      expect(booking.passenger.name).toBe('John Doe');
      expect(booking.passenger.age).toBe(30);
      expect(booking.passenger.gender).toBe('male');
      expect(booking.passenger.passport).toBe('AB1234567');
      expect(booking.passenger.email).toBe('john.doe@example.com');
      expect(booking.passenger.phone).toBe('+1234567890');
      expect(booking.payment).toBeDefined();
      expect(booking.payment.id).toBeDefined();
      expect(booking.payment.amount).toBe(5000);
      expect(booking.payment.method).toBe('credit_card');
      expect(booking.payment.transactionId).toBe(bookingResult.transactionId);
      expect(booking.payment.status).toBe('completed');
      expect(booking.payment.cardLastFour).toBe('0366');
      expect(booking.bookingDate).toBeDefined();
    });

    it('should throw error for non-existent booking ID', async () => {
      const fakeBookingId = '00000000-0000-0000-0000-000000000000';

      await expect(
        bookingService.getBookingById(fakeBookingId, testUserId)
      ).rejects.toThrow('Booking not found');
    });

    it('should throw error when booking belongs to another user', async () => {
      // Create a booking for testUserId
      const bookingData: bookingService.BookingRequest = {
        lockId: testLockId,
        seatId: testSeatId,
        flightId: testFlightId,
        passengerName: 'John Doe',
        passengerAge: 30,
        passengerGender: 'male',
        passengerPassport: 'AB1234567',
        passengerEmail: 'john.doe@example.com',
        passengerPhone: '+1234567890',
        paymentDetails: {
          cardNumber: '4532015112830366',
          cvv: '123',
          expiryDate: '12/28',
          cardholderName: 'John Doe',
          paymentMethod: 'credit_card',
        },
      };

      const bookingResult = await bookingService.createBooking(testUserId, bookingData);

      // Create another user
      const otherUserResult = await pool.query(
        `INSERT INTO users (email, password_hash, phone, full_name)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        ['otheruser@example.com', 'hashedpassword', '+9876543210', 'Other User']
      );
      const otherUserId = otherUserResult.rows[0].id;

      // Try to access booking with different user
      await expect(
        bookingService.getBookingById(bookingResult.bookingId, otherUserId)
      ).rejects.toThrow('Unauthorized: Booking belongs to another user');

      // Clean up
      await pool.query('DELETE FROM users WHERE id = $1', [otherUserId]);
    });
  });
});
