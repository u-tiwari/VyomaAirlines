import { Router, IRouter } from 'express';
import { verifyToken } from '../middleware/auth';
import * as bookingsController from '../controllers/bookings.controller';

const router: IRouter = Router();

// POST /api/bookings - Create a new booking
router.post('/', verifyToken, bookingsController.createBooking);

// GET /api/bookings - Get user's bookings
router.get('/', verifyToken, bookingsController.getUserBookings);

// GET /api/bookings/:id - Get booking details
router.get('/:id', verifyToken, bookingsController.getBookingDetails);

export default router;
