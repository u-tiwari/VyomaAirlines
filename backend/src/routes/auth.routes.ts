import { Router } from 'express';
import { loginLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validation';
import { registerSchema, loginSchema, requestResetSchema, resetPasswordSchema } from '../utils/validators';
import * as authController from '../controllers/auth.controller';
import { verifyToken } from '../middleware/auth';

const router: Router = Router();

// POST /api/auth/register - User registration
// Requirements: 1.1, 1.2, 1.4, 1.6, 1.7, 1.8
router.post('/register', validate(registerSchema), authController.register);

// POST /api/auth/login - User login
// Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
router.post('/login', loginLimiter, validate(loginSchema), authController.login);

// GET /api/auth/me - Get current user
// Requirements: 2.1, 2.2
router.get('/me', verifyToken, authController.getCurrentUser);

// POST /api/auth/logout - User logout
router.post('/logout', (_, res) => {
  res.status(501).json({ message: 'Logout endpoint - to be implemented' });
});

// POST /api/auth/request-reset - Request password reset
// Requirements: 4.1, 4.2, 4.3
router.post('/request-reset', validate(requestResetSchema), authController.requestPasswordReset);

// POST /api/auth/reset-password - Reset password
// Requirements: 4.4, 4.5, 4.6
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);

export default router;
