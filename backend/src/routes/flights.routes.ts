import { Router } from 'express';
import { verifyToken } from '../middleware/auth';
import { searchFlights, getFlightDetails, getAirportSuggestions, getFlightSeats } from '../controllers/flights.controller';

const router: Router = Router();

// GET /api/flights/airports/search - Get airport suggestions (must be before /:id route)
router.get('/airports/search', getAirportSuggestions);

// GET /api/flights/search - Search for flights
router.get('/search', searchFlights);

// GET /api/flights/:id - Get flight details
router.get('/:id', verifyToken, getFlightDetails);

// GET /api/flights/:id/seats - Get seat availability for a flight
router.get('/:id/seats', verifyToken, getFlightSeats);

export default router;
