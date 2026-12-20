import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as seatLockService from '../services/seatLock.service';
import { logger } from '../utils/logger';

/**
 * Lock a seat for the authenticated user
 * POST /api/seats/lock
 * Requirements: 7.3, 7.4, 7.6, 7.8, 8.1, 8.2, 8.6
 */
export const lockSeat = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { seatId, flightId } = req.body;
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!seatId || !flightId) {
      res.status(400).json({ error: 'seatId and flightId are required' });
      return;
    }

    const result = await seatLockService.lockSeat(userId, seatId, flightId);

    res.status(200).json({
      success: true,
      lockId: result.lockId,
      expiresAt: result.expiresAt,
    });
  } catch (error: any) {
    logger.error('Lock seat controller error', { error, body: req.body });

    if (error.message === 'Seat not found') {
      res.status(404).json({ error: 'Seat not found' });
      return;
    }

    if (error.message === 'Seat not available') {
      res.status(409).json({ error: 'Seat is not available' });
      return;
    }

    if (error.message === 'Seat is currently locked by another user') {
      res.status(409).json({ error: 'Seat is currently locked by another user' });
      return;
    }

    res.status(500).json({ error: 'Failed to lock seat' });
  }
};

/**
 * Release a seat lock
 * DELETE /api/seats/lock/:lockId
 * Requirements: 8.5
 */
export const releaseSeatLock = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { lockId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!lockId) {
      res.status(400).json({ error: 'lockId is required' });
      return;
    }

    await seatLockService.releaseSeatLock(lockId, userId);

    res.status(200).json({ success: true });
  } catch (error: any) {
    logger.error('Release seat lock controller error', { error, lockId: req.params.lockId });

    if (error.message === 'Lock not found or unauthorized') {
      res.status(404).json({ error: 'Lock not found or unauthorized' });
      return;
    }

    res.status(500).json({ error: 'Failed to release seat lock' });
  }
};

/**
 * Get seat lock status
 * GET /api/seats/lock/:lockId/status
 * Requirements: 7.6, 8.1
 */
export const getSeatLockStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { lockId } = req.params;

    if (!lockId) {
      res.status(400).json({ error: 'lockId is required' });
      return;
    }

    const status = await seatLockService.getSeatLockStatus(lockId);

    res.status(200).json(status);
  } catch (error: any) {
    logger.error('Get seat lock status controller error', { error, lockId: req.params.lockId });
    res.status(500).json({ error: 'Failed to get seat lock status' });
  }
};
