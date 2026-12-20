/**
 * Payment Validation Utilities
 * 
 * This module provides validation functions for payment processing:
 * - Card number validation using Luhn algorithm
 * - CVV format validation
 * - Expiry date validation
 */

/**
 * Validates a credit/debit card number using the Luhn algorithm (mod 10 check)
 * 
 * The Luhn algorithm:
 * 1. Starting from the rightmost digit, double every second digit
 * 2. If doubling results in a number > 9, subtract 9
 * 3. Sum all digits
 * 4. If sum % 10 === 0, the card number is valid
 * 
 * @param cardNumber - The card number to validate (may contain spaces or dashes)
 * @returns true if the card number is valid, false otherwise
 * 
 * @example
 * validateCardNumber('4532015112830366') // true (valid Visa test card)
 * validateCardNumber('1234567890123456') // false (invalid)
 * validateCardNumber('4532-0151-1283-0366') // true (spaces/dashes are removed)
 */
export function validateCardNumber(cardNumber: string): boolean {
  // Handle edge cases
  if (!cardNumber || typeof cardNumber !== 'string') {
    return false;
  }

  // Remove spaces and dashes
  const cleaned = cardNumber.replace(/[\s-]/g, '');

  // Check if only digits
  if (!/^\d+$/.test(cleaned)) {
    return false;
  }

  // Check length (13-19 digits for valid card numbers)
  if (cleaned.length < 13 || cleaned.length > 19) {
    return false;
  }

  // Luhn algorithm
  let sum = 0;
  let isEven = false;

  // Process digits from right to left
  for (let i = cleaned.length - 1; i >= 0; i--) {
    let digit = parseInt(cleaned[i], 10);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
}

/**
 * Validates CVV (Card Verification Value) format
 * 
 * CVV must be:
 * - 3 digits for most cards (Visa, Mastercard, Discover)
 * - 4 digits for American Express
 * 
 * @param cvv - The CVV to validate
 * @returns true if the CVV format is valid, false otherwise
 * 
 * @example
 * validateCVV('123') // true
 * validateCVV('1234') // true
 * validateCVV('12') // false (too short)
 * validateCVV('12345') // false (too long)
 * validateCVV('abc') // false (not digits)
 */
export function validateCVV(cvv: string): boolean {
  // Handle edge cases
  if (!cvv || typeof cvv !== 'string') {
    return false;
  }

  // CVV must be 3 or 4 digits
  const cvvRegex = /^\d{3,4}$/;
  return cvvRegex.test(cvv);
}

/**
 * Validates expiry date format and ensures it's in the future
 * 
 * Accepts formats:
 * - MM/YY (e.g., "12/25")
 * - MM/YYYY (e.g., "12/2025")
 * 
 * Validation rules:
 * - Month must be 01-12
 * - Year must be current year or later
 * - If year is current year, month must be current month or later
 * 
 * @param expiryDate - The expiry date string in MM/YY or MM/YYYY format
 * @returns true if the expiry date is valid and in the future, false otherwise
 * 
 * @example
 * validateExpiryDate('12/25') // true (if current date is before Dec 2025)
 * validateExpiryDate('12/2025') // true (if current date is before Dec 2025)
 * validateExpiryDate('01/20') // false (expired)
 * validateExpiryDate('13/25') // false (invalid month)
 * validateExpiryDate('00/25') // false (invalid month)
 */
export function validateExpiryDate(expiryDate: string): boolean {
  // Handle edge cases
  if (!expiryDate || typeof expiryDate !== 'string') {
    return false;
  }

  // Parse MM/YY or MM/YYYY format
  const parts = expiryDate.split('/');
  if (parts.length !== 2) {
    return false;
  }

  const monthStr = parts[0].trim();
  const yearStr = parts[1].trim();

  // Validate month format (must be 2 digits)
  if (!/^\d{2}$/.test(monthStr)) {
    return false;
  }

  // Validate year format (must be 2 or 4 digits)
  if (!/^\d{2}$/.test(yearStr) && !/^\d{4}$/.test(yearStr)) {
    return false;
  }

  const month = parseInt(monthStr, 10);
  let year = parseInt(yearStr, 10);

  // Validate month range (1-12)
  if (month < 1 || month > 12) {
    return false;
  }

  // Convert 2-digit year to 4-digit year
  if (yearStr.length === 2) {
    // Assume 20xx for years 00-99
    year += 2000;
  }

  // Get current date
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // getMonth() returns 0-11

  // Check if year is in the past
  if (year < currentYear) {
    return false;
  }

  // If year is current year, check if month is in the past
  if (year === currentYear && month < currentMonth) {
    return false;
  }

  return true;
}

/**
 * Payment Transaction Result
 * 
 * Represents the result of a payment processing attempt
 */
export interface PaymentTransactionResult {
  success: boolean;
  transactionId: string;
  message: string;
  timestamp: Date;
}

/**
 * Payment Details
 * 
 * Contains all information needed to process a payment
 */
export interface PaymentDetails {
  cardNumber: string;
  cvv: string;
  expiryDate: string;
  amount: number;
  cardholderName: string;
}

/**
 * Generates a unique transaction ID in the format: TXN-{timestamp}-{random}
 * 
 * @returns A unique transaction ID string
 * 
 * @example
 * generateTransactionId() // "TXN-1709123456789-A1B2C3"
 */
export function generateTransactionId(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `TXN-${timestamp}-${random}`;
}

/**
 * Simulates payment processing through a payment gateway
 * 
 * This function simulates realistic payment processing with:
 * - Validation of payment details
 * - Realistic processing delay (1-2 seconds)
 * - Success/failure determination based on validation rules
 * - Unique transaction ID generation
 * 
 * Success criteria:
 * - Card number passes Luhn validation
 * - CVV is valid format
 * - Expiry date is valid and in the future
 * - Amount is greater than 0
 * 
 * @param paymentDetails - The payment information to process
 * @returns Promise resolving to PaymentTransactionResult
 * 
 * @example
 * const result = await processPayment({
 *   cardNumber: '4532015112830366',
 *   cvv: '123',
 *   expiryDate: '12/25',
 *   amount: 299.99,
 *   cardholderName: 'John Doe'
 * });
 * 
 * if (result.success) {
 *   console.log('Payment successful:', result.transactionId);
 * } else {
 *   console.log('Payment failed:', result.message);
 * }
 */
export async function processPayment(
  paymentDetails: PaymentDetails
): Promise<PaymentTransactionResult> {
  // Simulate realistic payment processing delay (1-2 seconds)
  const delay = 1000 + Math.random() * 1000;
  await new Promise(resolve => setTimeout(resolve, delay));

  const { cardNumber, cvv, expiryDate, amount, cardholderName } = paymentDetails;

  // Validate amount
  if (!amount || amount <= 0) {
    return {
      success: false,
      transactionId: generateTransactionId(),
      message: 'Invalid payment amount. Amount must be greater than 0.',
      timestamp: new Date()
    };
  }

  // Validate cardholder name
  if (!cardholderName || cardholderName.trim().length === 0) {
    return {
      success: false,
      transactionId: generateTransactionId(),
      message: 'Cardholder name is required.',
      timestamp: new Date()
    };
  }

  // Validate card number using Luhn algorithm
  if (!validateCardNumber(cardNumber)) {
    return {
      success: false,
      transactionId: generateTransactionId(),
      message: 'Invalid card number. Please check and try again.',
      timestamp: new Date()
    };
  }

  // Validate CVV
  if (!validateCVV(cvv)) {
    return {
      success: false,
      transactionId: generateTransactionId(),
      message: 'Invalid CVV. CVV must be 3 or 4 digits.',
      timestamp: new Date()
    };
  }

  // Validate expiry date
  if (!validateExpiryDate(expiryDate)) {
    return {
      success: false,
      transactionId: generateTransactionId(),
      message: 'Invalid or expired card. Please check the expiry date.',
      timestamp: new Date()
    };
  }

  // All validations passed - payment successful
  return {
    success: true,
    transactionId: generateTransactionId(),
    message: 'Payment processed successfully.',
    timestamp: new Date()
  };
}
