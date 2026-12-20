import { Request, Response } from 'express';
import { pool } from '../config/database';
import { hashPassword } from '../services/auth.service';
import { logger } from '../utils/logger';
import { CreateUserInput } from '../models/user.model';
import { AuthRequest } from '../middleware/auth';

/**
 * User registration endpoint
 * Requirements: 1.1, 1.2, 1.4, 1.6, 1.7, 1.8
 */
export const register = async (req: Request, res: Response): Promise<void> => {
  const { email, password, phone, fullName }: CreateUserInput = req.body;

  try {
    // Check for duplicate email (Requirement 1.7)
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      res.status(409).json({ 
        success: false,
        error: 'Email is already registered' 
      });
      return;
    }

    // Hash password with bcrypt cost factor 10 (Requirement 1.5)
    const passwordHash = await hashPassword(password);

    // Create user record (Requirement 1.6)
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, phone, full_name) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id, email, phone, full_name, created_at`,
      [email, passwordHash, phone, fullName]
    );

    const user = result.rows[0];

    logger.info('User registered successfully', { userId: user.id, email: user.email });

    // Return success response (Requirement 1.6)
    res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.full_name,
        createdAt: user.created_at
      }
    });
  } catch (error) {
    logger.error('Registration error', { error, email });
    res.status(500).json({
      success: false,
      error: 'Registration failed. Please try again.'
    });
  }
};

/**
 * User login endpoint
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
 */
export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  try {
    // Query user by email
    const result = await pool.query(
      'SELECT id, email, password_hash, phone, full_name FROM users WHERE email = $1',
      [email]
    );

    // Return generic error if user not found or password invalid (Requirement 2.4)
    if (result.rows.length === 0) {
      res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
      return;
    }

    const user = result.rows[0];

    // Verify credentials with bcrypt compare (Requirement 2.3)
    const { comparePassword, generateToken, setAuthCookie, createSession } = await import('../services/auth.service');
    const isValidPassword = await comparePassword(password, user.password_hash);

    // Return generic error for invalid credentials (Requirement 2.4)
    if (!isValidPassword) {
      res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
      return;
    }

    // Generate JWT token on success (Requirement 2.1)
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: 'user'
    });

    // Create session record (Requirement 2.5)
    await createSession(user.id, token);

    // Set HTTP-only cookie (Requirement 2.2)
    setAuthCookie(res, token);

    logger.info('User logged in successfully', { userId: user.id, email: user.email });

    // Return success response
    res.status(200).json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.full_name
      }
    });
  } catch (error) {
    logger.error('Login error', { error, email });
    res.status(500).json({
      success: false,
      error: 'Login failed. Please try again.'
    });
  }
};

/**
 * Get current user endpoint
 * Returns the authenticated user's information
 * Requirements: 2.1, 2.2
 */
export const getCurrentUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Not authenticated'
      });
      return;
    }

    // Fetch full user data from database
    const result = await pool.query(
      'SELECT id, email, phone, full_name FROM users WHERE id = $1',
      [req.user.userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: 'User not found'
      });
      return;
    }

    const user = result.rows[0];

    res.status(200).json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.full_name
      }
    });
  } catch (error) {
    logger.error('Get current user error', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user data'
    });
  }
};

export const logout = async (_req: Request, res: Response): Promise<void> => {
  // To be implemented
  res.status(501).json({ message: 'Logout controller - to be implemented' });
};

export const requestPasswordReset = async (req: Request, res: Response): Promise<void> => {
  const { email } = req.body;

  try {
    // Find user by email
    const result = await pool.query(
      'SELECT id, email FROM users WHERE email = $1',
      [email]
    );

    // Always return success to prevent email enumeration (Requirement 4.1)
    if (result.rows.length === 0) {
      res.status(200).json({
        success: true,
        message: 'If an account exists with this email, a password reset link has been sent.'
      });
      return;
    }

    const user = result.rows[0];

    // Generate reset token (Requirement 4.2)
    const { createResetToken } = await import('../services/auth.service');
    const resetToken = await createResetToken(user.id);

    // Send reset email (Requirement 4.3)
    const { sendPasswordResetEmail } = await import('../services/email.service');
    await sendPasswordResetEmail(user.email, resetToken);

    logger.info('Password reset requested', { userId: user.id, email: user.email });

    res.status(200).json({
      success: true,
      message: 'If an account exists with this email, a password reset link has been sent.'
    });
  } catch (error) {
    logger.error('Request password reset error', { error, email });
    res.status(500).json({
      success: false,
      error: 'Failed to process password reset request. Please try again.'
    });
  }
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  const { token, newPassword } = req.body;

  try {
    // Verify reset token (Requirement 4.5)
    const { verifyResetToken, markResetTokenUsed, hashPassword, invalidateUserSessions } = await import('../services/auth.service');
    const userId = await verifyResetToken(token);

    if (!userId) {
      res.status(400).json({
        success: false,
        error: 'Invalid or expired reset token'
      });
      return;
    }

    // Hash new password (Requirement 4.4)
    const passwordHash = await hashPassword(newPassword);

    // Update password
    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [passwordHash, userId]
    );

    // Mark token as used
    await markResetTokenUsed(token);

    // Invalidate all existing sessions (Requirement 4.6)
    await invalidateUserSessions(userId);

    logger.info('Password reset successful', { userId });

    res.status(200).json({
      success: true,
      message: 'Password reset successful. Please log in with your new password.'
    });
  } catch (error) {
    logger.error('Reset password error', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to reset password. Please try again.'
    });
  }
};
