import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { jwtConfig } from '../config/jwt';
import { pool } from '../config/database';
import { logger } from '../utils/logger';

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
  };
}

/**
 * JWT verification middleware
 * Validates JWT token from HTTP-only cookie and checks session validity
 * Requirements: 2.1, 2.2, 2.5, 2.7, 17.1, 17.2
 */
export const verifyToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.cookies[jwtConfig.cookieName];

    if (!token) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    // Verify JWT token signature and expiration
    const decoded = jwt.verify(token, jwtConfig.secret) as {
      userId: string;
      email: string;
      role: string;
    };

    // Hash the token to compare with stored session
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Check if session is still valid (not invalidated)
    const sessionResult = await pool.query(
      'SELECT * FROM sessions WHERE user_id = $1 AND token_hash = $2 AND expires_at > NOW()',
      [decoded.userId, tokenHash]
    );

    if (sessionResult.rows.length === 0) {
      res.status(401).json({ error: 'Session expired' });
      return;
    }

    // Attach user to request
    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      logger.warn('Invalid JWT token', { error: error.message });
      res.status(401).json({ error: 'Invalid token' });
      return;
    }
    
    if (error instanceof jwt.TokenExpiredError) {
      logger.warn('JWT token expired', { error: error.message });
      res.status(401).json({ error: 'Token expired' });
      return;
    }
    
    logger.error('Token verification error', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
