import { Router, IRouter } from 'express';
import { verifyToken } from '../middleware/auth';
import { getTicket, downloadTicketPDF } from '../controllers/tickets.controller';

const router: IRouter = Router();

// GET /api/tickets/:bookingId/download - Download ticket as PDF (must be before /:bookingId)
router.get('/:bookingId/download', verifyToken, downloadTicketPDF);

// GET /api/tickets/:bookingId - Get digital ticket
router.get('/:bookingId', verifyToken, getTicket);

export default router;
