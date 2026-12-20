import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as bookingService from '../services/booking.service';
import { logger } from '../utils/logger';

/**
 * Create a new booking
 * POST /api/bookings
 * Requirements: 9.1-9.8, 10.1-10.10, 11.1-11.5, 8.4
 */
export const createBooking = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    // Validate required fields
    const {
      lockId,
      seatId,
      flightId,
      passenger,
      payment,
    } = req.body;

    if (!lockId || !seatId || !flightId) {
      res.status(400).json({ error: 'lockId, seatId, and flightId are required' });
      return;
    }

    if (!passenger || !passenger.fullName || !passenger.age || !passenger.gender || !passenger.passportNumber) {
      res.status(400).json({ error: 'All passenger details are required' });
      return;
    }

    if (!payment || !payment.cardNumber || !payment.cvv || !payment.expiryMonth || !payment.expiryYear || !payment.cardholderName) {
      res.status(400).json({ error: 'All payment details are required' });
      return;
    }

    const passengerEmail = passenger.email || req.user?.email || 'traveler@vyoma.com';
    const passengerPhone = passenger.phone || '0000000000';

    const bookingData: bookingService.BookingRequest = {
      lockId,
      seatId,
      flightId,
      passengerName: passenger.fullName,
      passengerAge: passenger.age,
      passengerGender: passenger.gender,
      passengerPassport: passenger.passportNumber,
      passengerEmail,
      passengerPhone,
      paymentDetails: {
        cardNumber: payment.cardNumber,
        cvv: payment.cvv,
        expiryDate: `${String(payment.expiryMonth).padStart(2, '0')}/${String(payment.expiryYear).slice(-2)}`,
        cardholderName: payment.cardholderName,
        paymentMethod: payment.method || 'credit_card'
      },
    };

    const result = await bookingService.createBooking(userId, bookingData);

    res.status(201).json(result);
  } catch (error: any) {
    logger.error('Create booking controller error', { error: error.message, body: req.body });

    // Handle specific error cases
    if (error.message === 'Seat lock expired or invalid') {
      res.status(409).json({
        success: false,
        error: 'Seat lock has expired. Please select the seat again.'
      });
      return;
    }

    if (error.message === 'Unauthorized: Lock belongs to another user') {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to book this seat.'
      });
      return;
    }

    if (error.message.includes('Payment processing failed')) {
      res.status(402).json({
        success: false,
        error: error.message
      });
      return;
    }

    if (error.message.includes('Invalid') || error.message.includes('required')) {
      res.status(400).json({
        success: false,
        error: error.message
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: 'Failed to create booking. Please try again.'
    });
  }
};

export const getUserBookings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const bookings = await bookingService.getUserBookings(userId);

    res.status(200).json({
      success: true,
      bookings,
    });
  } catch (error: any) {
    logger.error('Get user bookings controller error', {
      error: error.message,
      userId: req.user?.userId
    });

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve bookings. Please try again.'
    });
  }
};

/**
 * Get single booking details by ID
 * GET /api/bookings/:id
 * Requirements: 13.3
 */
export const getBookingDetails = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const bookingId = req.params.id;

    // Validate booking ID format (UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!bookingId || !uuidRegex.test(bookingId)) {
      res.status(400).json({
        success: false,
        error: 'Invalid booking ID format'
      });
      return;
    }

    const booking = await bookingService.getBookingById(bookingId, userId);

    res.status(200).json({
      success: true,
      booking,
    });
  } catch (error: any) {
    logger.error('Get booking details controller error', {
      error: error.message,
      bookingId: req.params.id,
      userId: req.user?.userId
    });

    // Handle specific error cases
    if (error.message === 'Booking not found') {
      res.status(404).json({
        success: false,
        error: 'Booking not found'
      });
      return;
    }

    if (error.message === 'Unauthorized: Booking belongs to another user') {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to view this booking'
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve booking details. Please try again.'
    });
  }
};
