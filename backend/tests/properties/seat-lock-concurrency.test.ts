/**
 * Property-Based Tests for Seat Lock Concurrency
 * 
 * Property 8: Seat Lock Exclusivity
 * **Validates: Requirements 7.8, 8.2**
 * 
 * These tests verify that when multiple users attempt to lock the same seat
 * concurrently, only one lock succeeds. The seat locking mechanism must maintain
 * exclusivity using SERIALIZABLE isolation and SELECT FOR UPDATE.
 * 
 * PREREQUISITES:
 * - PostgreSQL test database must be running
 * - Run: npm run test:setup (or manually create airline_booking_test database)
 * - Run: npm run migrate:up (to create schema in test database)
 * - Set environment variables: DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
 */

import * as fc from 'fast-check';
import { Pool } from 'pg';
import { lockSeat } from '../../src/services/seatLock.service';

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

// Helper function to clean up test data
async function cleanupTestData() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM seat_locks');
    await client.query('DELETE FROM bookings');
    await client.query('DELETE FROM payments');
    await client.query('DELETE FROM seats');
    await client.query('DELETE FROM flights');
    await client.query('DELETE FROM users');
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// Helper function to create a test user
async function createTestUser(email: string, fullName: string): Promise<string> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'INSERT INTO users (email, password_hash, phone, full_name) VALUES ($1, $2, $3, $4) RETURNING id',
      [email, 'test_hash', '1234567890', fullName]
    );
    return result.rows[0].id;
  } finally {
    client.release();
  }
}

// Helper function to create a test flight
async function createTestFlight(
  airlineName: string,
  flightNumber: string,
  origin: string,
  destination: string
): Promise<string> {
  const client = await pool.connect();
  try {
    const departureTime = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const arrivalTime = new Date(Date.now() + 28 * 60 * 60 * 1000);
    
    const result = await client.query(
      `INSERT INTO flights (airline_name, flight_number, origin, destination, departure_time, arrival_time, base_price, aircraft_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [airlineName, flightNumber, origin, destination, departureTime, arrivalTime, 4500.00, 'Airbus A320']
    );
    return result.rows[0].id;
  } finally {
    client.release();
  }
}

// Helper function to create a test seat
async function createTestSeat(
  flightId: string,
  seatNumber: string,
  seatClass: string
): Promise<string> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'INSERT INTO seats (flight_id, seat_number, seat_class, status) VALUES ($1, $2, $3, $4) RETURNING id',
      [flightId, seatNumber, seatClass, 'available']
    );
    return result.rows[0].id;
  } finally {
    client.release();
  }
}

// Arbitraries for test data
const userDataArbitrary = fc.record({
  email: fc.emailAddress(),
  fullName: fc.string({ minLength: 3, maxLength: 100 }),
});

const flightDataArbitrary = fc.record({
  airlineName: fc.constantFrom('IndiGo', 'Air India', 'SpiceJet', 'Vistara'),
  flightNumber: fc.string({ minLength: 4, maxLength: 10 }).map(s => s.toUpperCase()),
  origin: fc.constantFrom('DEL', 'BOM', 'BLR', 'MAA', 'HYD'),
  destination: fc.constantFrom('DEL', 'BOM', 'BLR', 'MAA', 'HYD'),
});

const seatDataArbitrary = fc.record({
  seatNumber: fc.nat({ max: 30 }).chain(row => 
    fc.constantFrom('A', 'B', 'C', 'D', 'E', 'F').map(col => `${row + 1}${col}`)
  ),
  seatClass: fc.constantFrom('economy', 'business', 'first'),
});

describe('Property 8: Seat Lock Exclusivity', () => {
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
   * Property: Only one user can lock a seat at a time
   * 
   * For any seat and any number of concurrent lock attempts by different users,
   * exactly one lock should succeed and all others should fail.
   * 
   * This test REQUIRES database connection.
   */
  test('should allow only one user to lock a seat when multiple users attempt concurrently', async () => {
    if (!dbAvailable) {
      console.warn('Skipping test: Database not available');
      return;
    }

    await fc.assert(
      fc.asyncProperty(
        fc.array(userDataArbitrary, { minLength: 2, maxLength: 5 }),
        flightDataArbitrary,
        seatDataArbitrary,
        async (usersData, flightData, seatData) => {
          // Ensure origin and destination are different
          if (flightData.origin === flightData.destination) {
            flightData.destination = flightData.origin === 'DEL' ? 'BOM' : 'DEL';
          }

          // Create test flight
          const flightId = await createTestFlight(
            flightData.airlineName,
            flightData.flightNumber,
            flightData.origin,
            flightData.destination
          );

          // Create test seat
          const seatId = await createTestSeat(flightId, seatData.seatNumber, seatData.seatClass);

          // Create test users
          const userIds = await Promise.all(
            usersData.map((userData, index) => 
              createTestUser(`${userData.email}_${index}`, userData.fullName)
            )
          );

          // Attempt to lock the same seat concurrently by all users
          const lockAttempts = userIds.map(userId =>
            lockSeat(userId, seatId, flightId).catch(error => ({ error: error.message }))
          );

          const results = await Promise.all(lockAttempts);

          // Count successful locks
          const successfulLocks = results.filter(result => 
            result && 'lockId' in result && result.lockId
          );

          const failedLocks = results.filter(result => 
            result && 'error' in result
          );

          // Exactly one lock should succeed
          expect(successfulLocks.length).toBe(1);

          // All other attempts should fail
          expect(failedLocks.length).toBe(userIds.length - 1);

          // Verify the seat is locked in the database
          const seatCheck = await pool.query(
            'SELECT status FROM seats WHERE id = $1',
            [seatId]
          );
          expect(seatCheck.rows[0].status).toBe('locked');

          // Verify exactly one lock record exists
          const lockCheck = await pool.query(
            'SELECT COUNT(*) as count FROM seat_locks WHERE seat_id = $1',
            [seatId]
          );
          expect(parseInt(lockCheck.rows[0].count)).toBe(1);
        }
      ),
      { numRuns: 20 }
    );
  });

  /**
   * Property: Concurrent lock attempts on different seats succeed independently
   * 
   * For any set of users attempting to lock different seats concurrently,
   * all lock attempts should succeed without interference.
   * 
   * This test REQUIRES database connection.
   */
  test('should allow concurrent locks on different seats without interference', async () => {
    if (!dbAvailable) {
      console.warn('Skipping test: Database not available');
      return;
    }

    await fc.assert(
      fc.asyncProperty(
        fc.array(userDataArbitrary, { minLength: 2, maxLength: 5 }),
        flightDataArbitrary,
        fc.array(seatDataArbitrary, { minLength: 2, maxLength: 5 }),
        async (usersData, flightData, seatsData) => {
          // Ensure we have at least as many seats as users
          if (seatsData.length < usersData.length) {
            return; // Skip this test case
          }

          // Ensure origin and destination are different
          if (flightData.origin === flightData.destination) {
            flightData.destination = flightData.origin === 'DEL' ? 'BOM' : 'DEL';
          }

          // Create test flight
          const flightId = await createTestFlight(
            flightData.airlineName,
            flightData.flightNumber,
            flightData.origin,
            flightData.destination
          );

          // Create unique seat numbers to avoid duplicates
          const uniqueSeatsData = seatsData.slice(0, usersData.length);
          const seatNumbers = new Set<string>();
          uniqueSeatsData.forEach((seat, index) => {
            let seatNumber = seat.seatNumber;
            while (seatNumbers.has(seatNumber)) {
              seatNumber = `${parseInt(seatNumber) + 1}${seatNumber.slice(-1)}`;
            }
            seatNumbers.add(seatNumber);
            uniqueSeatsData[index] = { ...seat, seatNumber };
          });

          // Create test seats
          const seatIds = await Promise.all(
            uniqueSeatsData.map(seatData =>
              createTestSeat(flightId, seatData.seatNumber, seatData.seatClass)
            )
          );

          // Create test users
          const userIds = await Promise.all(
            usersData.map((userData, index) =>
              createTestUser(`${userData.email}_${index}`, userData.fullName)
            )
          );

          // Each user attempts to lock a different seat concurrently
          const lockAttempts = userIds.map((userId, index) =>
            lockSeat(userId, seatIds[index], flightId).catch(error => ({ error: error.message }))
          );

          const results = await Promise.all(lockAttempts);

          // All locks should succeed
          const successfulLocks = results.filter(result =>
            result && 'lockId' in result && result.lockId
          );

          expect(successfulLocks.length).toBe(userIds.length);

          // Verify all seats are locked
          const seatsCheck = await pool.query(
            'SELECT COUNT(*) as count FROM seats WHERE id = ANY($1) AND status = $2',
            [seatIds, 'locked']
          );
          expect(parseInt(seatsCheck.rows[0].count)).toBe(seatIds.length);

          // Verify lock records exist for all seats
          const locksCheck = await pool.query(
            'SELECT COUNT(*) as count FROM seat_locks WHERE seat_id = ANY($1)',
            [seatIds]
          );
          expect(parseInt(locksCheck.rows[0].count)).toBe(seatIds.length);
        }
      ),
      { numRuns: 15 }
    );
  });

  /**
   * Property: Lock exclusivity is maintained across transaction retries
   * 
   * Even when transactions experience serialization failures and retry,
   * only one lock should ultimately succeed for a given seat.
   * 
   * This test REQUIRES database connection.
   */
  test('should maintain lock exclusivity even with transaction conflicts', async () => {
    if (!dbAvailable) {
      console.warn('Skipping test: Database not available');
      return;
    }

    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 3, max: 10 }),
        flightDataArbitrary,
        seatDataArbitrary,
        async (numUsers, flightData, seatData) => {
          // Ensure origin and destination are different
          if (flightData.origin === flightData.destination) {
            flightData.destination = flightData.origin === 'DEL' ? 'BOM' : 'DEL';
          }

          // Create test flight
          const flightId = await createTestFlight(
            flightData.airlineName,
            flightData.flightNumber,
            flightData.origin,
            flightData.destination
          );

          // Create test seat
          const seatId = await createTestSeat(flightId, seatData.seatNumber, seatData.seatClass);

          // Create multiple test users
          const userIds = await Promise.all(
            Array.from({ length: numUsers }, (_, index) =>
              createTestUser(`user${index}@test.com`, `User ${index}`)
            )
          );

          // Simulate high contention by attempting locks with minimal delay
          const lockAttempts = userIds.map(userId =>
            lockSeat(userId, seatId, flightId).catch(error => ({ error: error.message }))
          );

          const results = await Promise.all(lockAttempts);

          // Count successful and failed locks
          const successfulLocks = results.filter(result =>
            result && 'lockId' in result && result.lockId
          );

          const failedLocks = results.filter(result =>
            result && 'error' in result
          );

          // Exactly one lock should succeed
          expect(successfulLocks.length).toBe(1);

          // All other attempts should fail
          expect(failedLocks.length).toBe(numUsers - 1);

          // Verify database state is consistent
          const seatCheck = await pool.query(
            'SELECT status FROM seats WHERE id = $1',
            [seatId]
          );
          expect(seatCheck.rows[0].status).toBe('locked');

          // Verify exactly one lock record exists
          const lockCheck = await pool.query(
            'SELECT COUNT(*) as count FROM seat_locks WHERE seat_id = $1',
            [seatId]
          );
          expect(parseInt(lockCheck.rows[0].count)).toBe(1);

          // Verify the lock belongs to one of the users who attempted
          const lockOwnerCheck = await pool.query(
            'SELECT user_id FROM seat_locks WHERE seat_id = $1',
            [seatId]
          );
          expect(userIds).toContain(lockOwnerCheck.rows[0].user_id);
        }
      ),
      { numRuns: 15 }
    );
  });

  /**
   * Property: Lock attempts fail gracefully with appropriate error messages
   * 
   * For any failed lock attempt due to concurrent access, the system should
   * return a clear error message without corrupting database state.
   * 
   * This test REQUIRES database connection.
   */
  test('should fail gracefully with clear error messages when seat is already locked', async () => {
    if (!dbAvailable) {
      console.warn('Skipping test: Database not available');
      return;
    }

    await fc.assert(
      fc.asyncProperty(
        userDataArbitrary,
        userDataArbitrary,
        flightDataArbitrary,
        seatDataArbitrary,
        async (user1Data, user2Data, flightData, seatData) => {
          // Ensure origin and destination are different
          if (flightData.origin === flightData.destination) {
            flightData.destination = flightData.origin === 'DEL' ? 'BOM' : 'DEL';
          }

          // Create test flight
          const flightId = await createTestFlight(
            flightData.airlineName,
            flightData.flightNumber,
            flightData.origin,
            flightData.destination
          );

          // Create test seat
          const seatId = await createTestSeat(flightId, seatData.seatNumber, seatData.seatClass);

          // Create two test users
          const user1Id = await createTestUser(user1Data.email, user1Data.fullName);
          const user2Id = await createTestUser(`${user2Data.email}_2`, user2Data.fullName);

          // First user locks the seat
          const firstLock = await lockSeat(user1Id, seatId, flightId);
          expect(firstLock).toHaveProperty('lockId');

          // Second user attempts to lock the same seat
          let errorMessage = '';
          try {
            await lockSeat(user2Id, seatId, flightId);
          } catch (error: any) {
            errorMessage = error.message;
          }

          // Error message should be clear and informative
          expect(errorMessage).toBeTruthy();
          expect(errorMessage.toLowerCase()).toMatch(/locked|not available|unavailable/);

          // Verify database state is consistent
          const seatCheck = await pool.query(
            'SELECT status FROM seats WHERE id = $1',
            [seatId]
          );
          expect(seatCheck.rows[0].status).toBe('locked');

          // Verify only the first lock exists
          const lockCheck = await pool.query(
            'SELECT user_id FROM seat_locks WHERE seat_id = $1',
            [seatId]
          );
          expect(lockCheck.rows.length).toBe(1);
          expect(lockCheck.rows[0].user_id).toBe(user1Id);
        }
      ),
      { numRuns: 20 }
    );
  });

  /**
   * Property: Seat status and lock records remain synchronized
   * 
   * For any seat lock operation (success or failure), the seat status
   * and seat_locks table should remain synchronized.
   * 
   * This test REQUIRES database connection.
   */
  test('should maintain synchronization between seat status and lock records', async () => {
    if (!dbAvailable) {
      console.warn('Skipping test: Database not available');
      return;
    }

    await fc.assert(
      fc.asyncProperty(
        fc.array(userDataArbitrary, { minLength: 2, maxLength: 4 }),
        flightDataArbitrary,
        seatDataArbitrary,
        async (usersData, flightData, seatData) => {
          // Ensure origin and destination are different
          if (flightData.origin === flightData.destination) {
            flightData.destination = flightData.origin === 'DEL' ? 'BOM' : 'DEL';
          }

          // Create test flight
          const flightId = await createTestFlight(
            flightData.airlineName,
            flightData.flightNumber,
            flightData.origin,
            flightData.destination
          );

          // Create test seat
          const seatId = await createTestSeat(flightId, seatData.seatNumber, seatData.seatClass);

          // Create test users
          const userIds = await Promise.all(
            usersData.map((userData, index) =>
              createTestUser(`${userData.email}_${index}`, userData.fullName)
            )
          );

          // Attempt concurrent locks
          const lockAttempts = userIds.map(userId =>
            lockSeat(userId, seatId, flightId).catch(error => ({ error: error.message }))
          );

          await Promise.all(lockAttempts);

          // Check seat status
          const seatCheck = await pool.query(
            'SELECT status FROM seats WHERE id = $1',
            [seatId]
          );

          // Check lock records
          const lockCheck = await pool.query(
            'SELECT COUNT(*) as count FROM seat_locks WHERE seat_id = $1 AND expires_at > NOW()',
            [seatId]
          );

          const seatStatus = seatCheck.rows[0].status;
          const activeLockCount = parseInt(lockCheck.rows[0].count);

          // If seat is locked, there should be exactly one active lock
          if (seatStatus === 'locked') {
            expect(activeLockCount).toBe(1);
          }

          // If seat is available, there should be no active locks
          if (seatStatus === 'available') {
            expect(activeLockCount).toBe(0);
          }

          // Seat status should be either 'locked' or 'available', never 'booked' in this test
          expect(['locked', 'available']).toContain(seatStatus);
        }
      ),
      { numRuns: 20 }
    );
  });
});
