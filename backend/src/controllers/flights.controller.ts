import { Request, Response, NextFunction } from 'express';
import { pool } from '../config/database';
import { logger } from '../utils/logger';
import { generateDynamicFlights, getVirtualSeatAvailability } from '../services/flightGeneration.service';

/**
 * Flight search endpoint
 * GET /api/flights/search
 * Query parameters: origin, destination, departureDate, returnDate (optional), passengers, class
 */
export const searchFlights = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { origin, destination, departureDate, returnDate, passengers, class: travelClass } = req.query;

    // Validate required parameters
    if (!origin || !destination || !departureDate || !passengers || !travelClass) {
      res.status(400).json({
        success: false,
        error: {
          type: 'VALIDATION_ERROR',
          message: 'Missing required parameters: origin, destination, departureDate, passengers, class',
        },
      });
      return;
    }

    // Validate passenger count (1-9)
    const passengerCount = parseInt(passengers as string, 10);
    if (isNaN(passengerCount) || passengerCount < 1 || passengerCount > 9) {
      res.status(400).json({
        success: false,
        error: {
          type: 'VALIDATION_ERROR',
          message: 'Passengers must be between 1 and 9',
        },
      });
      return;
    }

    // Validate travel class
    const validClasses = ['economy', 'business', 'first'];
    if (!validClasses.includes(travelClass as string)) {
      res.status(400).json({
        success: false,
        error: {
          type: 'VALIDATION_ERROR',
          message: 'Invalid travel class. Must be economy, business, or first',
        },
      });
      return;
    }

    // Validate departure date (no past dates)
    const departureDateObj = new Date(departureDate as string);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isNaN(departureDateObj.getTime())) {
      res.status(400).json({
        success: false,
        error: {
          type: 'VALIDATION_ERROR',
          message: 'Invalid departure date format',
        },
      });
      return;
    }

    if (departureDateObj < today) {
      res.status(400).json({
        success: false,
        error: {
          type: 'VALIDATION_ERROR',
          message: 'Departure date cannot be in the past',
        },
      });
      return;
    }

    // Validate return date if provided (must be after departure)
    if (returnDate) {
      const returnDateObj = new Date(returnDate as string);

      if (isNaN(returnDateObj.getTime())) {
        res.status(400).json({
          success: false,
          error: {
            type: 'VALIDATION_ERROR',
            message: 'Invalid return date format',
          },
        });
        return;
      }

      if (returnDateObj <= departureDateObj) {
        res.status(400).json({
          success: false,
          error: {
            type: 'VALIDATION_ERROR',
            message: 'Return date must be after departure date',
          },
        });
        return;
      }
    }

    // Query real flights from database
    const searchQuery = `
      SELECT 
        f.id,
        f.airline_name,
        f.flight_number,
        f.origin,
        f.destination,
        f.departure_time,
        f.arrival_time,
        f.base_price,
        f.aircraft_type,
        f.status,
        (
          SELECT COUNT(*) 
          FROM seats s
          WHERE s.flight_id = f.id 
            AND s.seat_class = $4 
            AND s.status = 'available'
            AND NOT EXISTS (
              SELECT 1 FROM seat_locks sl 
              WHERE sl.seat_id = s.id AND sl.expires_at > NOW()
            )
        ) as available_seats,
        (
          SELECT COUNT(*)
          FROM seats s
          WHERE s.flight_id = f.id
            AND s.seat_class = $4
        ) as total_seats
      FROM flights f
      WHERE f.status = 'scheduled'
        AND f.origin ILIKE '%' || $1 || '%'
        AND f.destination ILIKE '%' || $2 || '%'
        AND DATE(f.departure_time) = $3
    `;

    const flightResult = await pool.query(searchQuery, [
      origin as string,
      destination as string,
      departureDate as string,
      travelClass as string
    ]);

    logger.info('Queried database for flights', {
      origin,
      destination,
      departureDate,
      flightCount: flightResult.rows.length,
    });

    // Calculate available seats and pricing for each flight from real DB data
    const flights = flightResult.rows.map((flight) => {
      const availableSeats = parseInt(flight.available_seats, 10);
      const totalSeats = parseInt(flight.total_seats, 10);

      // Calculate price with class multiplier
      const classMultipliers: { [key: string]: number } = {
        economy: 1.0,
        business: 2.5,
        first: 4.0,
      };

      const basePrice = parseFloat(flight.base_price);
      const classMultiplier = classMultipliers[travelClass as string] || 1.0;

      // Apply demand-based pricing (higher price when fewer seats available)
      const occupancyRate = totalSeats > 0 ? (totalSeats - availableSeats) / totalSeats : 0;
      const demandMultiplier = 1 + (occupancyRate * 0.5); // Up to 50% increase based on demand

      const finalPrice = Math.round(basePrice * classMultiplier * demandMultiplier * 100) / 100;

      // Calculate flight duration
      const departureTime = new Date(flight.departure_time);
      const arrivalTime = new Date(flight.arrival_time);
      const durationMs = arrivalTime.getTime() - departureTime.getTime();
      const hours = Math.floor(durationMs / (1000 * 60 * 60));
      const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
      const duration = `${hours}h ${minutes}m`;

      return {
        id: flight.id,
        airlineName: flight.airline_name,
        flightNumber: flight.flight_number,
        origin: flight.origin,
        destination: flight.destination,
        departureTime: flight.departure_time,
        arrivalTime: flight.arrival_time,
        duration,
        price: finalPrice,
        availableSeats,
        aircraftType: flight.aircraft_type,
      };
    });

    // Filter out flights with no available seats or not enough for passengers
    const availableFlights = flights.filter((flight) => flight.availableSeats >= passengerCount);

    logger.info('Flight search completed', {
      origin,
      destination,
      departureDate,
      resultsCount: availableFlights.length,
    });

    res.status(200).json({
      success: true,
      flights: availableFlights,
    });
  } catch (error) {
    logger.error('Error searching flights', error);
    next(error);
  }
};

/**
 * Get flight details by ID
 * GET /api/flights/:id
 * Requirements: 6.4, 6.5
 */
export const getFlightDetails = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const query = `
      SELECT 
        id,
        airline_name,
        flight_number,
        origin,
        destination,
        departure_time,
        arrival_time,
        base_price,
        aircraft_type,
        status
      FROM flights
      WHERE id = $1
    `;

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: {
          type: 'NOT_FOUND_ERROR',
          message: 'Flight not found',
        },
      });
      return;
    }

    const flight = result.rows[0];

    // Calculate flight duration
    const departureTime = new Date(flight.departure_time);
    const arrivalTime = new Date(flight.arrival_time);
    const durationMs = arrivalTime.getTime() - departureTime.getTime();
    const hours = Math.floor(durationMs / (1000 * 60 * 60));
    const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
    const duration = `${hours}h ${minutes}m`;

    // Calculate pricing for all classes
    const basePrice = parseFloat(flight.base_price);
    const classMultipliers: { [key: string]: number } = {
      economy: 1.0,
      business: 2.5,
      first: 4.0,
    };

    // Get seat availability for each class
    const seatAvailabilityQuery = `
      SELECT 
        seat_class,
        COUNT(*) FILTER (WHERE status = 'available') as available_count,
        COUNT(*) as total_count
      FROM seats
      WHERE flight_id = $1
      GROUP BY seat_class
    `;

    const seatResult = await pool.query(seatAvailabilityQuery, [id]);

    // Calculate pricing with demand-based adjustments for each class
    const pricing: { [key: string]: { price: number; availableSeats: number } } = {};

    for (const seatClass of ['economy', 'business', 'first']) {
      const seatData = seatResult.rows.find((row) => row.seat_class === seatClass);
      const availableSeats = seatData ? parseInt(seatData.available_count, 10) : 0;
      const totalSeats = seatData ? parseInt(seatData.total_count, 10) : 0;

      const classMultiplier = classMultipliers[seatClass] || 1.0;

      // Apply demand-based pricing
      const occupancyRate = totalSeats > 0 ? (totalSeats - availableSeats) / totalSeats : 0;
      const demandMultiplier = 1 + (occupancyRate * 0.5); // Up to 50% increase based on demand

      const finalPrice = Math.round(basePrice * classMultiplier * demandMultiplier * 100) / 100;

      pricing[seatClass] = {
        price: finalPrice,
        availableSeats,
      };
    }

    logger.info('Flight details retrieved', { flightId: id });

    res.status(200).json({
      success: true,
      flight: {
        id: flight.id,
        airlineName: flight.airline_name,
        flightNumber: flight.flight_number,
        origin: flight.origin,
        destination: flight.destination,
        departureTime: flight.departure_time,
        arrivalTime: flight.arrival_time,
        duration,
        basePrice: flight.base_price,
        aircraftType: flight.aircraft_type,
        status: flight.status,
        pricing,
      },
    });
  } catch (error) {
    logger.error('Error fetching flight details', error);
    next(error);
  }
};

/**
 * Get airport suggestions for autocomplete
 * GET /api/flights/airports/search?q=query
 */
export const getAirportSuggestions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { q } = req.query;

    if (!q || typeof q !== 'string') {
      res.status(400).json({
        success: false,
        error: {
          type: 'VALIDATION_ERROR',
          message: 'Query parameter "q" is required',
        },
      });
      return;
    }

    // Get unique airports (both origins and destinations) that match the query
    const query = `
      SELECT DISTINCT airport
      FROM (
        SELECT origin as airport FROM flights WHERE origin ILIKE '%' || $1 || '%'
        UNION
        SELECT destination as airport FROM flights WHERE destination ILIKE '%' || $1 || '%'
      ) AS airports
      ORDER BY airport
      LIMIT 10
    `;

    const result = await pool.query(query, [q]);

    const airports = result.rows.map((row) => row.airport);

    res.status(200).json({
      success: true,
      airports,
    });
  } catch (error) {
    logger.error('Error fetching airport suggestions', error);
    next(error);
  }
};

/**
 * Get seat availability for a flight
 * GET /api/flights/:id/seats
 * Requirements: 4.4, 7.1
 */
export const getFlightSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    // Check if flight exists
    const flightQuery = `
      SELECT id, aircraft_type
      FROM flights
      WHERE id = $1 AND status = 'scheduled'
    `;

    const flightResult = await pool.query(flightQuery, [id]);

    if (flightResult.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: {
          type: 'NOT_FOUND_ERROR',
          message: 'Flight not found',
        },
      });
      return;
    }

    const flight = flightResult.rows[0];

    // Get all seats for the flight
    const seatsQuery = `
      SELECT 
        s.id,
        s.seat_number,
        s.seat_class,
        s.status,
        sl.expires_at
      FROM seats s
      LEFT JOIN seat_locks sl ON s.id = sl.seat_id AND sl.expires_at > NOW()
      WHERE s.flight_id = $1
      ORDER BY s.seat_number
    `;

    const seatsResult = await pool.query(seatsQuery, [id]);

    // Map seats to include lock status
    const seats = seatsResult.rows.map((seat) => ({
      id: seat.id,
      seatNumber: seat.seat_number,
      class: seat.seat_class,
      status: seat.expires_at ? 'locked' : seat.status,
      lockedUntil: seat.expires_at || undefined,
    }));

    // Determine seat layout based on aircraft type
    let layout;
    if (flight.aircraft_type === 'Boeing 737' || flight.aircraft_type === 'Airbus A320') {
      layout = {
        rows: 34,
        columns: ['A', 'B', 'C', 'D', 'E', 'F'],
        aisles: [2, 3], // Aisle between C-D
      };
    } else if (flight.aircraft_type === 'Boeing 777') {
      layout = {
        rows: 47,
        columns: ['A', 'B', 'C', 'D', 'E', 'F'],
        aisles: [2, 3], // Aisle between C-D
      };
    } else {
      // Default layout
      layout = {
        rows: 30,
        columns: ['A', 'B', 'C', 'D', 'E', 'F'],
        aisles: [2, 3],
      };
    }

    logger.info('Flight seats retrieved', { flightId: id, seatCount: seats.length });

    res.status(200).json({
      success: true,
      seats,
      layout,
    });
  } catch (error) {
    logger.error('Error fetching flight seats', error);
    next(error);
  }
};
