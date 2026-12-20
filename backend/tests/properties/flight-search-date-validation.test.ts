/**
 * Property-Based Tests for Flight Search Date Validation
 * 
 * Property 6: Date Constraint Validation
 * **Validates: Requirements 6.2, 6.3**
 * 
 * These tests verify that:
 * - No past dates are allowed for departure (Requirement 6.2)
 * - Return date must be after departure date (Requirement 6.3)
 * - Date validation is consistent across all searches
 * 
 * PREREQUISITES:
 * - PostgreSQL test database must be running
 * - Run: npm run test:setup (or manually create airline_booking_test database)
 * - Run: npm run migrate:up (to create schema in test database)
 * - Set environment variables: DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
 */

import * as fc from 'fast-check';
import request from 'supertest';
import express, { Express } from 'express';
import { Pool } from 'pg';
import { searchFlights } from '../../src/controllers/flights.controller';
import { errorHandler } from '../../src/middleware/errorHandler';

// Database connection pool
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'airline_booking_test',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

// Flag to track if database is available
let dbAvailable = false;

// Create Express app for testing
function createTestApp(): Express {
  const app = express();
  app.use(express.json());
  app.get('/api/flights/search', searchFlights);
  app.use(errorHandler);
  return app;
}

// Helper function to clean up test data
async function cleanupTestData() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM bookings');
    await client.query('DELETE FROM seat_locks');
    await client.query('DELETE FROM seats');
    await client.query('DELETE FROM flights');
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// Helper function to create a test flight
async function createTestFlight(departureTime: Date): Promise<string> {
  const client = await pool.connect();
  try {
    const arrivalTime = new Date(departureTime.getTime() + 3 * 60 * 60 * 1000); // 3 hours later
    const result = await client.query(
      `INSERT INTO flights (airline_name, flight_number, origin, destination, departure_time, arrival_time, base_price, aircraft_type, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id`,
      ['Test Airlines', 'TA123', 'NYC', 'LAX', departureTime, arrivalTime, 299.99, 'Boeing 737', 'scheduled']
    );
    
    // Create some seats for the flight
    const flightId = result.rows[0].id;
    await client.query(
      `INSERT INTO seats (flight_id, seat_number, seat_class, status)
       VALUES ($1, '12A', 'economy', 'available')`,
      [flightId]
    );
    
    return flightId;
  } finally {
    client.release();
  }
}

// Arbitraries for test data
const pastDateArbitrary = fc.date({
  max: new Date(Date.now() - 24 * 60 * 60 * 1000), // At least 1 day in the past
});

const futureDateArbitrary = fc.date({
  min: new Date(Date.now() + 24 * 60 * 60 * 1000), // At least 1 day in the future
  max: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // Up to 1 year in the future
});

const validSearchParamsArbitrary = fc.record({
  origin: fc.constantFrom('NYC', 'LAX', 'SFO', 'ORD', 'MIA'),
  destination: fc.constantFrom('NYC', 'LAX', 'SFO', 'ORD', 'MIA'),
  passengers: fc.integer({ min: 1, max: 9 }),
  class: fc.constantFrom('economy', 'business', 'first'),
});

describe('Property 6: Date Constraint Validation', () => {
  let app: Express;

  beforeAll(async () => {
    // Check if database is available
    try {
      const client = await pool.connect();
      client.release();
      dbAvailable = true;
      // Clean up test database
      await cleanupTestData();
    } catch (error) {
      console.warn('Database not available. Skipping database-dependent tests.');
      dbAvailable = false;
    }

    app = createTestApp();
  });

  afterEach(async () => {
    // Clean up after each test if database is available
    if (dbAvailable) {
      await cleanupTestData();
    }
  });

  afterAll(async () => {
    // Close database connection
    if (dbAvailable) {
      await pool.end();
    }
  });

  /**
   * Property: Past departure dates are always rejected
   * 
   * For any date in the past, the flight search endpoint should reject
   * the request with a validation error indicating that departure dates
   * cannot be in the past.
   * 
   * Validates: Requirement 6.2
   */
  test('should reject all past departure dates', async () => {
    if (!dbAvailable) {
      console.warn('Skipping test: Database not available');
      return;
    }

    await fc.assert(
      fc.asyncProperty(
        pastDateArbitrary,
        validSearchParamsArbitrary,
        async (pastDate, searchParams) => {
          // Ensure origin and destination are different
          if (searchParams.origin === searchParams.destination) {
            searchParams.destination = searchParams.origin === 'NYC' ? 'LAX' : 'NYC';
          }

          const response = await request(app)
            .get('/api/flights/search')
            .query({
              origin: searchParams.origin,
              destination: searchParams.destination,
              departureDate: pastDate.toISOString().split('T')[0],
              passengers: searchParams.passengers,
              class: searchParams.class,
            });

          // Should return 400 Bad Request
          expect(response.status).toBe(400);
          expect(response.body.success).toBe(false);
          expect(response.body.error.type).toBe('VALIDATION_ERROR');
          expect(response.body.error.message).toContain('past');
        }
      ),
      { numRuns: 20 }
    );
  });

  /**
   * Property: Future departure dates are always accepted (when valid)
   * 
   * For any date in the future, the flight search endpoint should accept
   * the request and process it successfully (returning either flights or
   * an empty list, but not a validation error about the date).
   * 
   * Validates: Requirement 6.2
   */
  test('should accept all future departure dates', async () => {
    if (!dbAvailable) {
      console.warn('Skipping test: Database not available');
      return;
    }

    await fc.assert(
      fc.asyncProperty(
        futureDateArbitrary,
        validSearchParamsArbitrary,
        async (futureDate, searchParams) => {
          // Ensure origin and destination are different
          if (searchParams.origin === searchParams.destination) {
            searchParams.destination = searchParams.origin === 'NYC' ? 'LAX' : 'NYC';
          }

          // Create a test flight for this date
          await createTestFlight(futureDate);

          const response = await request(app)
            .get('/api/flights/search')
            .query({
              origin: searchParams.origin,
              destination: searchParams.destination,
              departureDate: futureDate.toISOString().split('T')[0],
              passengers: searchParams.passengers,
              class: searchParams.class,
            });

          // Should return 200 OK (even if no flights found)
          expect(response.status).toBe(200);
          expect(response.body.success).toBe(true);
          expect(response.body.flights).toBeDefined();
          expect(Array.isArray(response.body.flights)).toBe(true);
        }
      ),
      { numRuns: 20 }
    );
  });

  /**
   * Property: Today's date is always accepted as departure date
   * 
   * The current date (today) should always be accepted as a valid
   * departure date, as it is not in the past.
   * 
   * Validates: Requirement 6.2
   */
  test('should accept today as a valid departure date', async () => {
    if (!dbAvailable) {
      console.warn('Skipping test: Database not available');
      return;
    }

    await fc.assert(
      fc.asyncProperty(
        validSearchParamsArbitrary,
        async (searchParams) => {
          // Ensure origin and destination are different
          if (searchParams.origin === searchParams.destination) {
            searchParams.destination = searchParams.origin === 'NYC' ? 'LAX' : 'NYC';
          }

          const today = new Date();
          today.setHours(12, 0, 0, 0); // Set to noon to avoid timezone issues

          // Create a test flight for today
          await createTestFlight(today);

          const response = await request(app)
            .get('/api/flights/search')
            .query({
              origin: searchParams.origin,
              destination: searchParams.destination,
              departureDate: today.toISOString().split('T')[0],
              passengers: searchParams.passengers,
              class: searchParams.class,
            });

          // Should return 200 OK
          expect(response.status).toBe(200);
          expect(response.body.success).toBe(true);
          expect(response.body.flights).toBeDefined();
        }
      ),
      { numRuns: 10 }
    );
  });

  /**
   * Property: Return date must always be after departure date
   * 
   * For any return date that is on or before the departure date,
   * the flight search endpoint should reject the request with a
   * validation error.
   * 
   * Validates: Requirement 6.3
   */
  test('should reject return dates that are not after departure date', async () => {
    if (!dbAvailable) {
      console.warn('Skipping test: Database not available');
      return;
    }

    await fc.assert(
      fc.asyncProperty(
        futureDateArbitrary,
        fc.integer({ min: -30, max: 0 }), // Days offset (same day or before)
        validSearchParamsArbitrary,
        async (departureDate, daysOffset, searchParams) => {
          // Ensure origin and destination are different
          if (searchParams.origin === searchParams.destination) {
            searchParams.destination = searchParams.origin === 'NYC' ? 'LAX' : 'NYC';
          }

          // Calculate return date (same day or before departure)
          const returnDate = new Date(departureDate);
          returnDate.setDate(returnDate.getDate() + daysOffset);

          const response = await request(app)
            .get('/api/flights/search')
            .query({
              origin: searchParams.origin,
              destination: searchParams.destination,
              departureDate: departureDate.toISOString().split('T')[0],
              returnDate: returnDate.toISOString().split('T')[0],
              passengers: searchParams.passengers,
              class: searchParams.class,
            });

          // Should return 400 Bad Request
          expect(response.status).toBe(400);
          expect(response.body.success).toBe(false);
          expect(response.body.error.type).toBe('VALIDATION_ERROR');
          expect(response.body.error.message).toContain('after');
        }
      ),
      { numRuns: 20 }
    );
  });

  /**
   * Property: Return date after departure date is always accepted
   * 
   * For any return date that is strictly after the departure date,
   * the flight search endpoint should accept the request and process
   * it successfully.
   * 
   * Validates: Requirement 6.3
   */
  test('should accept return dates that are after departure date', async () => {
    if (!dbAvailable) {
      console.warn('Skipping test: Database not available');
      return;
    }

    await fc.assert(
      fc.asyncProperty(
        futureDateArbitrary,
        fc.integer({ min: 1, max: 30 }), // Days offset (1-30 days after)
        validSearchParamsArbitrary,
        async (departureDate, daysOffset, searchParams) => {
          // Ensure origin and destination are different
          if (searchParams.origin === searchParams.destination) {
            searchParams.destination = searchParams.origin === 'NYC' ? 'LAX' : 'NYC';
          }

          // Calculate return date (after departure)
          const returnDate = new Date(departureDate);
          returnDate.setDate(returnDate.getDate() + daysOffset);

          // Create test flights for both dates
          await createTestFlight(departureDate);
          await createTestFlight(returnDate);

          const response = await request(app)
            .get('/api/flights/search')
            .query({
              origin: searchParams.origin,
              destination: searchParams.destination,
              departureDate: departureDate.toISOString().split('T')[0],
              returnDate: returnDate.toISOString().split('T')[0],
              passengers: searchParams.passengers,
              class: searchParams.class,
            });

          // Should return 200 OK
          expect(response.status).toBe(200);
          expect(response.body.success).toBe(true);
          expect(response.body.flights).toBeDefined();
        }
      ),
      { numRuns: 20 }
    );
  });

  /**
   * Property: Date validation is consistent across multiple searches
   * 
   * For any sequence of flight searches with the same date constraints,
   * the validation behavior should be consistent - past dates always
   * rejected, future dates always accepted, return dates always validated
   * against departure dates.
   * 
   * Validates: Requirements 6.2, 6.3
   */
  test('should maintain consistent date validation across multiple searches', async () => {
    if (!dbAvailable) {
      console.warn('Skipping test: Database not available');
      return;
    }

    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            departureDate: fc.oneof(pastDateArbitrary, futureDateArbitrary),
            hasReturnDate: fc.boolean(),
            returnDaysOffset: fc.integer({ min: -10, max: 30 }),
            searchParams: validSearchParamsArbitrary,
          }),
          { minLength: 2, maxLength: 5 }
        ),
        async (searches) => {
          const results: Array<{ isPastDeparture: boolean; invalidReturn: boolean; status: number }> = [];

          for (const search of searches) {
            // Ensure origin and destination are different
            if (search.searchParams.origin === search.searchParams.destination) {
              search.searchParams.destination = search.searchParams.origin === 'NYC' ? 'LAX' : 'NYC';
            }

            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const isPastDeparture = search.departureDate < today;

            let invalidReturn = false;
            let returnDate: Date | undefined;

            if (search.hasReturnDate) {
              returnDate = new Date(search.departureDate);
              returnDate.setDate(returnDate.getDate() + search.returnDaysOffset);
              invalidReturn = returnDate <= search.departureDate;
            }

            // Create test flight if departure is in the future
            if (!isPastDeparture) {
              await createTestFlight(search.departureDate);
            }

            const query: any = {
              origin: search.searchParams.origin,
              destination: search.searchParams.destination,
              departureDate: search.departureDate.toISOString().split('T')[0],
              passengers: search.searchParams.passengers,
              class: search.searchParams.class,
            };

            if (search.hasReturnDate && returnDate) {
              query.returnDate = returnDate.toISOString().split('T')[0];
            }

            const response = await request(app)
              .get('/api/flights/search')
              .query(query);

            results.push({
              isPastDeparture,
              invalidReturn,
              status: response.status,
            });

            // Verify consistency
            if (isPastDeparture || invalidReturn) {
              // Should be rejected
              expect(response.status).toBe(400);
              expect(response.body.success).toBe(false);
              expect(response.body.error.type).toBe('VALIDATION_ERROR');
            } else {
              // Should be accepted
              expect(response.status).toBe(200);
              expect(response.body.success).toBe(true);
            }
          }

          // Verify all past departures were consistently rejected
          const pastDepartureResults = results.filter((r) => r.isPastDeparture);
          const allPastRejected = pastDepartureResults.every((r) => r.status === 400);
          expect(allPastRejected).toBe(true);

          // Verify all invalid returns were consistently rejected
          const invalidReturnResults = results.filter((r) => r.invalidReturn);
          const allInvalidReturnsRejected = invalidReturnResults.every((r) => r.status === 400);
          expect(allInvalidReturnsRejected).toBe(true);
        }
      ),
      { numRuns: 10 }
    );
  });

  /**
   * Property: Invalid date formats are rejected
   * 
   * For any invalid date string (malformed, non-date values),
   * the flight search endpoint should reject the request with
   * a validation error.
   * 
   * Validates: Requirements 6.2, 6.3
   */
  test('should reject invalid date formats', async () => {
    if (!dbAvailable) {
      console.warn('Skipping test: Database not available');
      return;
    }

    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(
          'invalid-date',
          '2024-13-01', // Invalid month
          '2024-02-30', // Invalid day
          'not-a-date',
          '99999999',
          '',
        ),
        validSearchParamsArbitrary,
        async (invalidDate, searchParams) => {
          // Ensure origin and destination are different
          if (searchParams.origin === searchParams.destination) {
            searchParams.destination = searchParams.origin === 'NYC' ? 'LAX' : 'NYC';
          }

          const response = await request(app)
            .get('/api/flights/search')
            .query({
              origin: searchParams.origin,
              destination: searchParams.destination,
              departureDate: invalidDate,
              passengers: searchParams.passengers,
              class: searchParams.class,
            });

          // Should return 400 Bad Request
          expect(response.status).toBe(400);
          expect(response.body.success).toBe(false);
          expect(response.body.error.type).toBe('VALIDATION_ERROR');
        }
      ),
      { numRuns: 10 }
    );
  });
});
