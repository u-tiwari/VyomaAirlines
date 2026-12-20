import { Request, Response } from 'express';
import { validateCardNumber, validateCVV, validateExpiryDate } from '../utils/payment';
import { logger } from '../utils/logger';

/**
 * Validate payment details without processing payment
 * POST /api/payments/validate
 * Requirements: 10.2, 10.3, 10.4
 * 
 * This endpoint validates payment details and returns detailed validation errors
 * for each field. It does NOT process the payment or charge anything.
 */
export const validatePayment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { cardNumber, cvv, expiryDate } = req.body;

    // Initialize error object
    const errors: {
      cardNumber: string | null;
      cvv: string | null;
      expiryDate: string | null;
    } = {
      cardNumber: null,
      cvv: null,
      expiryDate: null,
    };

    let isValid = true;

    // Validate card number
    if (!cardNumber || typeof cardNumber !== 'string') {
      errors.cardNumber = 'Card number is required';
      isValid = false;
    } else if (!validateCardNumber(cardNumber)) {
      errors.cardNumber = 'Invalid card number. Please check and try again.';
      isValid = false;
    }

    // Validate CVV
    if (!cvv || typeof cvv !== 'string') {
      errors.cvv = 'CVV is required';
      isValid = false;
    } else if (!validateCVV(cvv)) {
      errors.cvv = 'Invalid CVV. CVV must be 3 or 4 digits.';
      isValid = false;
    }

    // Validate expiry date
    if (!expiryDate || typeof expiryDate !== 'string') {
      errors.expiryDate = 'Expiry date is required';
      isValid = false;
    } else if (!validateExpiryDate(expiryDate)) {
      errors.expiryDate = 'Invalid or expired card. Please check the expiry date.';
      isValid = false;
    }

    // Return validation results
    res.status(200).json({
      valid: isValid,
      errors,
    });
  } catch (error: any) {
    logger.error('Payment validation controller error', { error, body: req.body });
    res.status(500).json({ error: 'Failed to validate payment details' });
  }
};
