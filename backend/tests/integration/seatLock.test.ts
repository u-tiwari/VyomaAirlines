import { pool } from '../../src/config/database';
import * as seatLockService from '../../src/services/seatLock.service';

/**
 * Integration tests for seat locking mechanism
 * Requirements: 7.3, 7.4, 7.6, 7.7, 7.8, 8.1-8.7
 */

describe('Seat Lock Service', () => {
  let testUserId: string;
  let testFlightId: string;
  let testSeatId: string;

  beforeAll(async () => {
    // Create test user
    const userResult = await pool.query(
      `INSERT INTO users (email, password_hash, phone, full_name)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ['test@example.com', 'hashedpassword', '+1234567890', 'Test User']
    );
    testUserId = userResult.rows[0].id;

    // Create test flight
    const flightResult = await pool.query(
      `INSERT INTO flights (airline_name, flight_number, origin, destination, departure_time, arrival_time, base_price, aircraft_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        'IndiGo',
        '6E101',
        'DEL',
        'BOM',
        new Date(Date.now() + 24 * 60 * 60 * 1000),
        new Date(Date.now() + 28 * 60 * 60 * 1000),
        4500.00,
        'Airbus A320',
      ]
    );
    testFlightId = flightResult.rows[0].id;

    // Create test seat
    const seatResult = await pool.query(
      `INSERT INTO seats (flight_id, seat_number, seat_class, status)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [testFlightId, '12A', 'economy', 'available']
    );
    testSeatId = seatResult.rows[0].id;
  });

  afterAll(async () => {
    // Clean up test data
    await pool.query('DELETE FROM seat_locks WHERE user_id = $1', [testUserId]);
    await pool.query('DELETE FROM seats WHERE id = $1', [testSeatId]);
    await pool.query('DELETE FROM flights WHERE id = $1', [testFlightId]);
    await pool.query('DELETE FROM users WHERE id = $1', [testUserId]);
    await pool.end();
  });

  afterEach(async () => {
    // Clean up locks after each test
    await pool.query('DELETE FROM seat_locks WHERE user_id = $1', [testUserId]);
    await pool.query('UPDATE seats SET status = $1 WHERE id = $2', ['available', testSeatId]);
  });

  describe('lockSeat', () => {
    it('should successfully lock an available seat', async () => {
      const result = await seatLockService.lockSeat(testUserId, testSeatId, testFlightId);

      expect(result).toHaveProperty('lockId');
      expect(result).toHaveProperty('expiresAt');
      expect(result.expiresAt).toBeInstanceOf(Date);

      // Verify seat status changed to locked
      const seatCheck = await pool.query('SELECT status FROM seats WHERE id = $1', [testSeatId]);
      expect(seatCheck.rows[0].status).toBe('locked');

      // Verify lock record created
      const lockCheck = await pool.query('SELECT * FROM seat_locks WHERE id = $1', [result.lockId]);
      expect(lockCheck.rows.length).toBe(1);
      expect(lockCheck.rows[0].user_id).toBe(testUserId);
      expect(lockCheck.rows[0].seat_id).toBe(testSeatId);
    });

    it('should reject locking a non-existent seat', async () => {
      const fakeSeatId = '00000000-0000-0000-0000-000000000000';
      await expect(
        seatLockService.lockSeat(testUserId, fakeSeatId, testFlightId)
      ).rejects.toThrow('Seat not found');
    });

    it('should reject locking an already locked seat', async () => {
      // Lock the seat first
      await seatLockService.lockSeat(testUserId, testSeatId, testFlightId);

      // Try to lock again
      await expect(
        seatLockService.lockSeat(testUserId, testSeatId, testFlightId)
      ).rejects.toThrow('Seat is currently locked by another user');
    });

    it('should set expiration time to 5 minutes from now', async () => {
      const beforeLock = Date.now();
      const result = await seatLockService.lockSeat(testUserId, testSeatId, testFlightId);
      const afterLock = Date.now();

      const expiresAt = new Date(result.expiresAt).getTime();
      const expectedExpiry = beforeLock + 5 * 60 * 1000;
      const tolerance = 5000; // 5 seconds tolerance

      expect(expiresAt).toBeGreaterThanOrEqual(expectedExpiry - tolerance);
      expect(expiresAt).toBeLessThanOrEqual(afterLock + 5 * 60 * 1000 + tolerance);
    });
  });

  describe('releaseSeatLock', () => {
    it('should successfully release a seat lock', async () => {
      // Lock the seat first
      const lockResult = await seatLockService.lockSeat(testUserId, testSeatId, testFlightId);

      // Release the lock
      await seatLockService.releaseSeatLock(lockResult.lockId, testUserId);

      // Verify lock deleted
      const lockCheck = await pool.query('SELECT * FROM seat_locks WHERE id = $1', [lockResult.lockId]);
      expect(lockCheck.rows.length).toBe(0);

      // Verify seat status changed to available
      const seatCheck = await pool.query('SELECT status FROM seats WHERE id = $1', [testSeatId]);
      expect(seatCheck.rows[0].status).toBe('available');
    });

    it('should reject releasing a non-existent lock', async () => {
      const fakeLockId = '00000000-0000-0000-0000-000000000000';
      await expect(
        seatLockService.releaseSeatLock(fakeLockId, testUserId)
      ).rejects.toThrow('Lock not found or unauthorized');
    });

    it('should reject releasing another user\'s lock', async () => {
      // Create another user
      const otherUserResult = await pool.query(
        `INSERT INTO users (email, password_hash, phone, full_name)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        ['other@example.com', 'hashedpassword', '+9876543210', 'Other User']
      );
      const otherUserId = otherUserResult.rows[0].id;

      try {
        // Lock the seat with first user
        const lockResult = await seatLockService.lockSeat(testUserId, testSeatId, testFlightId);

        // Try to release with other user
        await expect(
          seatLockService.releaseSeatLock(lockResult.lockId, otherUserId)
        ).rejects.toThrow('Lock not found or unauthorized');
      } finally {
        // Clean up other user
        await pool.query('DELETE FROM users WHERE id = $1', [otherUserId]);
      }
    });
  });

  describe('getSeatLockStatus', () => {
    it('should return active status for valid lock', async () => {
      const lockResult = await seatLockService.lockSeat(testUserId, testSeatId, testFlightId);

      const status = await seatLockService.getSeatLockStatus(lockResult.lockId);

      expect(status.active).toBe(true);
      expect(status.expiresAt).toBeInstanceOf(Date);
      expect(status.remainingSeconds).toBeGreaterThan(0);
      expect(status.remainingSeconds).toBeLessThanOrEqual(300); // 5 minutes
    });

    it('should return inactive status for non-existent lock', async () => {
      const fakeLockId = '00000000-0000-0000-0000-000000000000';
      const status = await seatLockService.getSeatLockStatus(fakeLockId);

      expect(status.active).toBe(false);
      expect(status.expiresAt).toBeNull();
      expect(status.remainingSeconds).toBe(0);
    });

    it('should calculate remaining seconds correctly', async () => {
      const lockResult = await seatLockService.lockSeat(testUserId, testSeatId, testFlightId);

      // Wait 2 seconds
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const status = await seatLockService.getSeatLockStatus(lockResult.lockId);

      expect(status.remainingSeconds).toBeLessThan(299); // Less than 5 minutes minus 1 second
      expect(status.remainingSeconds).toBeGreaterThan(295); // But not too much less
    });
  });

  describe('cleanupExpiredLocks', () => {
    it('should clean up expired locks', async () => {
      // Create an expired lock manually
      const expiredTime = new Date(Date.now() - 1000); // 1 second ago
      const lockResult = await pool.query(
        `INSERT INTO seat_locks (user_id, seat_id, flight_id, expires_at)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [testUserId, testSeatId, testFlightId, expiredTime]
      );
      const lockId = lockResult.rows[0].id;

      // Update seat to locked
      await pool.query('UPDATE seats SET status = $1 WHERE id = $2', ['locked', testSeatId]);

      // Run cleanup
      const cleanedCount = await seatLockService.cleanupExpiredLocks();

      expect(cleanedCount).toBeGreaterThan(0);

      // Verify lock deleted
      const lockCheck = await pool.query('SELECT * FROM seat_locks WHERE id = $1', [lockId]);
      expect(lockCheck.rows.length).toBe(0);

      // Verify seat status changed to available
      const seatCheck = await pool.query('SELECT status FROM seats WHERE id = $1', [testSeatId]);
      expect(seatCheck.rows[0].status).toBe('available');
    });

    it('should not affect active locks', async () => {
      // Create an active lock
      const lockResult = await seatLockService.lockSeat(testUserId, testSeatId, testFlightId);

      // Run cleanup
      await seatLockService.cleanupExpiredLocks();

      // Verify lock still exists
      const lockCheck = await pool.query('SELECT * FROM seat_locks WHERE id = $1', [lockResult.lockId]);
      expect(lockCheck.rows.length).toBe(1);

      // Verify seat still locked
      const seatCheck = await pool.query('SELECT status FROM seats WHERE id = $1', [testSeatId]);
      expect(seatCheck.rows[0].status).toBe('locked');
    });
  });
});
