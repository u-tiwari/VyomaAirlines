import { pool } from '../config/database';
import { logger } from '../utils/logger';
import { PoolClient } from 'pg';
import { processPayment, PaymentDetails } from '../utils/payment';

/**
 * Booking Service
 * Handles atomic booking transactions with seat locks, payments, and bookings
 * Requirements: 9.1-9.8, 10.1-10.10, 11.1-11.5, 8.4
 */

export interface PassengerDetails {
  fullName: string;
  age: number;
  gender: string;
  passportNumber: string;
  email: string;
  phone: string;
}

export interface PaymentInfo {
  cardNumber: string;
  cvv: string;
  expiryDate: string;
  cardholderName: string;
  paymentMethod: string;
}

export interface BookingRequest {
  lockId: string;
  seatId: string;
  flightId: string;
  passengerName: string;
  passengerAge: number;
  passengerGender: string;
  passengerPassport: string;
  passengerEmail: string;
  passengerPhone: string;
  paymentDetails: PaymentInfo;
}

export interface BookingResult {
  success: boolean;
  bookingId: string;
  ticketId: string;
  transactionId: string;
  message: string;
}

/**
 * Calculate price based on seat class
 */
function calculatePrice(basePrice: number, seatClass: string): number {
  const multipliers: { [key: string]: number } = {
    economy: 1.0,
    business: 2.5,
    first: 4.0,
  };
  return basePrice * (multipliers[seatClass] || 1.0);
}

/**
 * Create atomic booking transaction
 * 
 * Transaction Flow (all must succeed or rollback):
 * 1. Start database transaction with SERIALIZABLE isolation
 * 2. Verify seat lock is valid and not expired (SELECT FOR UPDATE)
 * 3. Validate payment details (card number, CVV, expiry)
 * 4. Get flight price and calculate total amount
 * 5. Create Payment record with 'pending' status
 * 6. Process payment via gateway simulation
 * 7. Update Payment status to 'completed' on success
 * 8. Create Booking record with passenger details
 * 9. Update Seat status to 'booked'
 * 10. Delete Seat_Lock record
 * 11. Commit transaction (rollback on any failure)
 * 
 * Requirements: 9.1-9.8, 10.1-10.10, 11.1-11.5, 8.4
 */
export async function createBooking(
  userId: string,
  bookingData: BookingRequest
): Promise<BookingResult> {
  const {
    lockId,
    seatId,
    flightId,
    passengerName,
    passengerAge,
    passengerGender,
    passengerPassport,
    passengerEmail,
    passengerPhone,
    paymentDetails,
  } = bookingData;

  const client: PoolClient = await pool.connect();
  let paymentId: string | null = null;

  try {
    await client.query('BEGIN');
    await client.query('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE');

    logger.info('Starting booking transaction', {
      userId,
      lockId,
      seatId,
      flightId,
    });

    // Step 1: Verify seat lock is still valid
    const lockCheck = await client.query(
      `SELECT id, user_id FROM seat_locks 
       WHERE id = $1 AND seat_id = $2 AND expires_at > NOW()
       FOR UPDATE`,
      [lockId, seatId]
    );

    if (lockCheck.rows.length === 0) {
      throw new Error('Seat lock expired or invalid');
    }

    // Verify lock ownership
    if (lockCheck.rows[0].user_id !== userId) {
      throw new Error('Unauthorized: Lock belongs to another user');
    }

    // Step 2: Get flight and seat information
    const flightResult = await client.query(
      `SELECT f.base_price, s.seat_class, s.seat_number, s.status
       FROM flights f
       JOIN seats s ON s.flight_id = f.id
       WHERE f.id = $1 AND s.id = $2
       FOR UPDATE`,
      [flightId, seatId]
    );

    if (flightResult.rows.length === 0) {
      throw new Error('Flight or seat not found');
    }

    const { base_price, seat_class, seat_number, status } = flightResult.rows[0];

    if (status !== 'locked') {
      throw new Error('Seat is not locked');
    }

    // Step 3: Calculate total amount
    const amount = calculatePrice(base_price, seat_class);

    logger.info('Calculated booking amount', {
      basePrice: base_price,
      seatClass: seat_class,
      amount,
    });

    // Step 4: Validate passenger details
    if (!passengerName || passengerName.trim().length === 0) {
      throw new Error('Passenger name is required');
    }

    if (passengerAge < 0 || passengerAge > 120) {
      throw new Error('Invalid passenger age');
    }

    if (!passengerEmail || !passengerEmail.includes('@')) {
      throw new Error('Valid email is required');
    }

    if (!passengerPhone || passengerPhone.trim().length === 0) {
      throw new Error('Phone number is required');
    }

    // Step 5: Create Payment record with 'pending' status
    const paymentResult = await client.query(
      `INSERT INTO payments (user_id, amount, payment_method, transaction_id, status, card_last_four)
       VALUES ($1, $2, $3, $4, 'pending', $5)
       RETURNING id`,
      [
        userId,
        amount,
        paymentDetails.paymentMethod,
        `TXN-PENDING-${Date.now()}`, // Temporary transaction ID
        paymentDetails.cardNumber.slice(-4),
      ]
    );

    paymentId = paymentResult.rows[0].id;

    logger.info('Payment record created', { paymentId, amount });

    // Step 6: Process payment via gateway simulation
    const paymentProcessDetails: PaymentDetails = {
      cardNumber: paymentDetails.cardNumber,
      cvv: paymentDetails.cvv,
      expiryDate: paymentDetails.expiryDate,
      amount: amount,
      cardholderName: paymentDetails.cardholderName,
    };

    const paymentProcessResult = await processPayment(paymentProcessDetails);

    if (!paymentProcessResult.success) {
      throw new Error(`Payment processing failed: ${paymentProcessResult.message}`);
    }

    const transactionId = paymentProcessResult.transactionId;

    logger.info('Payment processed successfully', {
      transactionId,
      paymentId,
    });

    // Step 7: Update Payment status to 'completed'
    await client.query(
      `UPDATE payments 
       SET status = 'completed', transaction_id = $1, updated_at = NOW() 
       WHERE id = $2`,
      [transactionId, paymentId]
    );

    // Step 8: Create Booking record
    const bookingResult = await client.query(
      `INSERT INTO bookings (
        user_id, flight_id, seat_id, payment_id,
        passenger_name, passenger_age, passenger_gender,
        passenger_passport, passenger_email, passenger_phone
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, ticket_id`,
      [
        userId,
        flightId,
        seatId,
        paymentId,
        passengerName,
        passengerAge,
        passengerGender,
        passengerPassport,
        passengerEmail,
        passengerPhone,
      ]
    );

    const bookingId = bookingResult.rows[0].id;
    const ticketId = bookingResult.rows[0].ticket_id;

    logger.info('Booking record created', { bookingId, ticketId });

    // Step 9: Update Seat status to 'booked'
    await client.query(
      `UPDATE seats SET status = 'booked' WHERE id = $1`,
      [seatId]
    );

    // Step 10: Delete Seat_Lock record
    await client.query(
      `DELETE FROM seat_locks WHERE id = $1`,
      [lockId]
    );

    // Step 11: Commit transaction
    await client.query('COMMIT');

    logger.info('Booking transaction completed successfully', {
      bookingId,
      ticketId,
      transactionId,
      userId,
      seatNumber: seat_number,
    });

    return {
      success: true,
      bookingId,
      ticketId,
      transactionId,
      message: 'Booking created successfully',
    };
  } catch (error: any) {
    await client.query('ROLLBACK');

    logger.error('Booking transaction failed', {
      userId,
      lockId,
      seatId,
      flightId,
      error: error.message,
      paymentId,
    });

    // If payment was created, mark as failed
    if (paymentId) {
      try {
        await pool.query(
          `UPDATE payments SET status = 'failed' WHERE id = $1`,
          [paymentId]
        );
      } catch (updateError) {
        logger.error('Failed to update payment status to failed', {
          paymentId,
          error: updateError,
        });
      }
    }

    throw error;
  } finally {
    client.release();
  }
}

/**
 * Get all bookings for a user
 * Sorted by departure date (upcoming first)
 * Requirements: 13.1, 13.2
 */
export async function getUserBookings(userId: string) {
  try {
    logger.info('Fetching user bookings', { userId });

    const result = await pool.query(
      `SELECT 
        b.id,
        b.ticket_id as "ticketId",
        b.booking_date as "bookingDate",
        b.passenger_name,
        b.passenger_age,
        b.passenger_gender,
        b.passenger_passport,
        b.passenger_email,
        b.passenger_phone,
        f.id as flight_id,
        f.airline_name,
        f.flight_number,
        f.origin,
        f.destination,
        f.departure_time,
        f.arrival_time,
        s.id as seat_id,
        s.seat_number,
        s.seat_class,
        p.id as payment_id,
        p.amount,
        p.payment_method,
        p.transaction_id,
        p.status as payment_status
       FROM bookings b
       JOIN flights f ON b.flight_id = f.id
       JOIN seats s ON b.seat_id = s.id
       JOIN payments p ON b.payment_id = p.id
       WHERE b.user_id = $1
       ORDER BY f.departure_time ASC`,
      [userId]
    );

    const bookings = result.rows.map((row) => ({
      id: row.id,
      ticketId: row.ticketId,
      flight: {
        id: row.flight_id,
        airlineName: row.airline_name,
        flightNumber: row.flight_number,
        origin: row.origin,
        destination: row.destination,
        departureTime: row.departure_time,
        arrivalTime: row.arrival_time,
      },
      seat: {
        id: row.seat_id,
        seatNumber: row.seat_number,
        seatClass: row.seat_class,
      },
      passenger: {
        name: row.passenger_name,
        age: row.passenger_age,
        gender: row.passenger_gender,
        passport: row.passenger_passport,
        email: row.passenger_email,
        phone: row.passenger_phone,
      },
      payment: {
        amount: parseFloat(row.amount),
        method: row.payment_method,
        transactionId: row.transaction_id,
        status: row.payment_status,
      },
      bookingDate: row.bookingDate,
    }));

    logger.info('User bookings retrieved', { userId, count: bookings.length });

    return bookings;
  } catch (error: any) {
    logger.error('Failed to retrieve user bookings', {
      userId,
      error: error.message,
    });
    throw error;
  }
}

/**
 * Get single booking by ID with ownership verification
 * Requirements: 13.3
 */
export async function getBookingById(bookingId: string, userId: string) {
  try {
    logger.info('Fetching booking details', { bookingId, userId });

    const result = await pool.query(
      `SELECT 
        b.id,
        b.user_id,
        b.ticket_id as "ticketId",
        b.booking_date as "bookingDate",
        b.passenger_name,
        b.passenger_age,
        b.passenger_gender,
        b.passenger_passport,
        b.passenger_email,
        b.passenger_phone,
        f.id as flight_id,
        f.airline_name,
        f.flight_number,
        f.origin,
        f.destination,
        f.departure_time,
        f.arrival_time,
        f.aircraft_type,
        s.id as seat_id,
        s.seat_number,
        s.seat_class,
        p.id as payment_id,
        p.amount,
        p.payment_method,
        p.transaction_id,
        p.status as payment_status,
        p.card_last_four
       FROM bookings b
       JOIN flights f ON b.flight_id = f.id
       JOIN seats s ON b.seat_id = s.id
       JOIN payments p ON b.payment_id = p.id
       WHERE b.id = $1`,
      [bookingId]
    );

    if (result.rows.length === 0) {
      throw new Error('Booking not found');
    }

    const row = result.rows[0];

    // Verify ownership
    if (row.user_id !== userId) {
      throw new Error('Unauthorized: Booking belongs to another user');
    }

    const booking = {
      id: row.id,
      ticketId: row.ticketId,
      flight: {
        id: row.flight_id,
        airlineName: row.airline_name,
        flightNumber: row.flight_number,
        origin: row.origin,
        destination: row.destination,
        departureTime: row.departure_time,
        arrivalTime: row.arrival_time,
        aircraftType: row.aircraft_type,
      },
      seat: {
        id: row.seat_id,
        seatNumber: row.seat_number,
        seatClass: row.seat_class,
      },
      passenger: {
        name: row.passenger_name,
        age: row.passenger_age,
        gender: row.passenger_gender,
        passport: row.passenger_passport,
        email: row.passenger_email,
        phone: row.passenger_phone,
      },
      payment: {
        id: row.payment_id,
        amount: parseFloat(row.amount),
        method: row.payment_method,
        transactionId: row.transaction_id,
        status: row.payment_status,
        cardLastFour: row.card_last_four,
      },
      bookingDate: row.bookingDate,
    };

    logger.info('Booking details retrieved', { bookingId, userId });

    return booking;
  } catch (error: any) {
    logger.error('Failed to retrieve booking details', {
      bookingId,
      userId,
      error: error.message,
    });
    throw error;
  }
}
