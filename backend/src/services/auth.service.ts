import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Response } from 'express';
import { jwtConfig } from '../config/jwt';
import { pool } from '../config/database';
import crypto from 'crypto';

/**
 * Hash a password using bcrypt with cost factor 10
 */
export const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
};

/**
 * Compare a plain text password with a hashed password
 */
export const comparePassword = async (
  password: string,
  hashedPassword: string
): Promise<boolean> => {
  return await bcrypt.compare(password, hashedPassword);
};

/**
 * JWT token payload interface
 */
export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
}

/**
 * Generate a JWT token for a user with 1-hour expiration
 * Requirements: 2.1, 2.2
 */
export const generateToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, jwtConfig.secret, {
    algorithm: 'HS256',
    expiresIn: '1h',
  });
};

/**
 * Verify a JWT token and return decoded payload
 * Requirements: 2.7, 17.2
 */
export const verifyToken = (token: string): JWTPayload => {
  return jwt.verify(token, jwtConfig.secret) as JWTPayload;
};

/**
 * Set JWT token in HTTP-only cookie with secure flags
 * Requirements: 2.2, 2.5
 */
export const setAuthCookie = (res: Response, token: string): void => {
  res.cookie(jwtConfig.cookieName, token, jwtConfig.cookieOptions);
};

/**
 * Clear authentication cookie
 */
export const clearAuthCookie = (res: Response): void => {
  res.clearCookie(jwtConfig.cookieName, jwtConfig.cookieOptions);
};

/**
 * Create a session record in the database
 * Requirements: 2.5
 */
export const createSession = async (userId: string, token: string): Promise<void> => {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + 3600000); // 1 hour

  await pool.query(
    'INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
    [userId, tokenHash, expiresAt]
  );
};

/**
 * Invalidate all sessions for a user
 * Requirements: 4.6
 */
export const invalidateUserSessions = async (userId: string): Promise<void> => {
  await pool.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
};

/**
 * Generate a secure password reset token
 * Requirements: 4.1, 4.2
 */
export const generateResetToken = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Create a password reset token record
 * Requirements: 4.1, 4.2
 */
export const createResetToken = async (userId: string): Promise<string> => {
  const token = generateResetToken();
  const expiresAt = new Date(Date.now() + 3600000); // 1 hour

  await pool.query(
    'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
    [userId, token, expiresAt]
  );

  return token;
};

/**
 * Verify a password reset token
 * Requirements: 4.4, 4.5
 */
export const verifyResetToken = async (token: string): Promise<string | null> => {
  const result = await pool.query(
    `SELECT user_id, expires_at, used 
     FROM password_reset_tokens 
     WHERE token = $1`,
    [token]
  );

  if (result.rows.length === 0) {
    return null; // Token not found
  }

  const resetToken = result.rows[0];

  // Check if token is expired
  if (new Date(resetToken.expires_at) < new Date()) {
    return null; // Token expired
  }

  // Check if token was already used
  if (resetToken.used) {
    return null; // Token already used
  }

  return resetToken.user_id;
};

/**
 * Mark a reset token as used
 * Requirements: 4.4
 */
export const markResetTokenUsed = async (token: string): Promise<void> => {
  await pool.query(
    'UPDATE password_reset_tokens SET used = TRUE WHERE token = $1',
    [token]
  );
};
