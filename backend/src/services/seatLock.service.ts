import { pool } from '../config/database';
import { logger } from '../utils/logger';
import { PoolClient } from 'pg';

/**
 * Seat Lock Service
 * Handles seat locking operations with transaction management
 * Requirements: 7.3, 7.4, 7.6, 7.7, 7.8, 8.1-8.7
 */

export interface SeatLockResult {
  lockId: string;
  expiresAt: Date;
}

export interface SeatLockStatus {
  active: boolean;
  expiresAt: Date | null;
  remainingSeconds: number;
}

/**
 * Lock a seat for a user with 5-minute expiration
 * Uses SERIALIZABLE isolation and SELECT FOR UPDATE for concurrency control
 * Requirements: 7.3, 7.4, 7.6, 7.8, 8.1, 8.2, 8.6
 */
export async function lockSeat(
  userId: string,
  seatId: string,
  flightId: string
): Promise<SeatLockResult> {
  const client: PoolClient = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE');

    // Check seat availability with row lock
    const seatCheck = await client.query(
      `SELECT id, status FROM seats 
       WHERE id = $1 AND flight_id = $2 
       FOR UPDATE`,
      [seatId, flightId]
    );

    if (seatCheck.rows.length === 0) {
      throw new Error('Seat not found');
    }

    if (seatCheck.rows[0].status !== 'available') {
      throw new Error('Seat not available');
    }

    // Check for active locks
    const lockCheck = await client.query(
      `SELECT id FROM seat_locks 
       WHERE seat_id = $1 AND expires_at > NOW()`,
      [seatId]
    );

    if (lockCheck.rows.length > 0) {
      throw new Error('Seat is currently locked by another user');
    }

    // Create lock with 5-minute expiration
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    const lockResult = await client.query(
      `INSERT INTO seat_locks (user_id, seat_id, flight_id, expires_at)
       VALUES ($1, $2, $3, $4)
       RETURNING id, expires_at`,
      [userId, seatId, flightId, expiresAt]
    );

    // Update seat status to locked
    await client.query(
      `UPDATE seats SET status = 'locked' WHERE id = $1`,
      [seatId]
    );

    await client.query('COMMIT');

    logger.info('Seat locked successfully', {
      userId,
      seatId,
      flightId,
      lockId: lockResult.rows[0].id,
      expiresAt: lockResult.rows[0].expires_at,
    });

    return {
      lockId: lockResult.rows[0].id,
      expiresAt: lockResult.rows[0].expires_at,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Seat lock failed', { userId, seatId, flightId, error });
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Release a seat lock manually
 * Verifies lock ownership before releasing
 * Requirements: 8.5
 */
export async function releaseSeatLock(
  lockId: string,
  userId: string
): Promise<void> {
  const client: PoolClient = await pool.connect();

  try {
    await client.query('BEGIN');

    // Verify lock ownership
    const lock = await client.query(
      `SELECT seat_id FROM seat_locks 
       WHERE id = $1 AND user_id = $2`,
      [lockId, userId]
    );

    if (lock.rows.length === 0) {
      throw new Error('Lock not found or unauthorized');
    }

    const seatId = lock.rows[0].seat_id;

    // Delete lock
    await client.query(
      `DELETE FROM seat_locks WHERE id = $1`,
      [lockId]
    );

    // Update seat status to available
    await client.query(
      `UPDATE seats SET status = 'available' WHERE id = $1`,
      [seatId]
    );

    await client.query('COMMIT');

    logger.info('Seat lock released', { lockId, userId, seatId });
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Seat lock release failed', { lockId, userId, error });
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Get seat lock status
 * Returns active status and remaining time
 * Requirements: 7.6, 8.1
 */
export async function getSeatLockStatus(
  lockId: string
): Promise<SeatLockStatus> {
  try {
    const result = await pool.query(
      `SELECT expires_at FROM seat_locks WHERE id = $1`,
      [lockId]
    );

    if (result.rows.length === 0) {
      return {
        active: false,
        expiresAt: null,
        remainingSeconds: 0,
      };
    }

    const expiresAt = new Date(result.rows[0].expires_at);
    const now = new Date();
    const remainingMs = expiresAt.getTime() - now.getTime();
    const remainingSeconds = Math.max(0, Math.floor(remainingMs / 1000));
    const active = remainingSeconds > 0;

    return {
      active,
      expiresAt,
      remainingSeconds,
    };
  } catch (error) {
    logger.error('Get seat lock status failed', { lockId, error });
    throw error;
  }
}

/**
 * Clean up expired seat locks
 * Called by background job every 60 seconds
 * Requirements: 7.7, 8.3
 */
export async function cleanupExpiredLocks(): Promise<number> {
  const client: PoolClient = await pool.connect();

  try {
    await client.query('BEGIN');

    // Find expired locks
    const expiredLocks = await client.query(
      `SELECT seat_id FROM seat_locks 
       WHERE expires_at <= NOW()`
    );

    if (expiredLocks.rows.length > 0) {
      const seatIds = expiredLocks.rows.map((row) => row.seat_id);

      // Release seats
      await client.query(
        `UPDATE seats 
         SET status = 'available' 
         WHERE id = ANY($1) AND status = 'locked'`,
        [seatIds]
      );

      // Delete expired locks
      const deleteResult = await client.query(
        `DELETE FROM seat_locks WHERE expires_at <= NOW()`
      );

      await client.query('COMMIT');

      const cleanedCount = deleteResult.rowCount || 0;
      if (cleanedCount > 0) {
        logger.info('Expired seat locks cleaned up', {
          count: cleanedCount,
          seatIds,
        });
      }

      return cleanedCount;
    }

    await client.query('COMMIT');
    return 0;
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Lock cleanup failed', error);
    throw error;
  } finally {
    client.release();
  }
}
