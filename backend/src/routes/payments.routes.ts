import { Router, type Router as RouterType } from 'express';
import { validatePayment } from '../controllers/payments.controller';
import { verifyToken } from '../middleware/auth';

const router: RouterType = Router();

// POST /api/payments/validate - Validate payment details
// No authentication required - this is for frontend validation feedback only
router.post('/validate', validatePayment);

// GET /api/payments/:transactionId - Get payment details
router.get('/:transactionId', verifyToken, (_req, res) => {
  res.status(501).json({ message: 'Get payment details endpoint - to be implemented' });
});

export default router;
