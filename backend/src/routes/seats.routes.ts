import { Router, type Router as RouterType } from 'express';
import { verifyToken } from '../middleware/auth';
import * as seatsController from '../controllers/seats.controller';

const router: RouterType = Router();

// POST /api/seats/lock - Lock a seat
router.post('/lock', verifyToken, seatsController.lockSeat);

// DELETE /api/seats/lock/:lockId - Release a seat lock
router.delete('/lock/:lockId', verifyToken, seatsController.releaseSeatLock);

// GET /api/seats/lock/:lockId/status - Get seat lock status
router.get('/lock/:lockId/status', verifyToken, seatsController.getSeatLockStatus);

export default router;
