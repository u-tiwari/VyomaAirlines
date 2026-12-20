import { validateCardNumber, validateCVV, validateExpiryDate } from '../../src/utils/payment';

describe('Payment Validation Utilities', () => {
  describe('validateCardNumber', () => {
    describe('valid card numbers', () => {
      it('should accept valid Visa test card', () => {
        expect(validateCardNumber('4532015112830366')).toBe(true);
      });

      it('should accept valid Mastercard test card', () => {
        expect(validateCardNumber('5425233430109903')).toBe(true);
      });

      it('should accept valid American Express test card', () => {
        expect(validateCardNumber('374245455400126')).toBe(true);
      });

      it('should accept card numbers with dashes', () => {
        expect(validateCardNumber('4532-0151-1283-0366')).toBe(true);
      });
    });

    describe('invalid card numbers', () => {

      it('should accept 13-digit card numbers', () => {
        expect(validateCardNumber('4222222222222')).toBe(true);
      });

      it('should accept card numbers with spaces', () => {
        expect(validateCardNumber('4532 0151 1283 0366')).toBe(true);
      });
      it('should reject card number with invalid Luhn checksum', () => {
        expect(validateCardNumber('1234567890123456')).toBe(false);
      });

      it('should reject card number that is too short', () => {
        expect(validateCardNumber('123456789012')).toBe(false);
      });

      it('should reject card number that is too long', () => {
        expect(validateCardNumber('12345678901234567890')).toBe(false);
      });

      it('should reject card number with letters', () => {
        expect(validateCardNumber('4532015112830abc')).toBe(false);
      });

      it('should reject card number with special characters', () => {
        expect(validateCardNumber('4532@151#283$366')).toBe(false);
      });

      it('should reject empty string', () => {
        expect(validateCardNumber('')).toBe(false);
      });

      it('should reject null/undefined', () => {
        expect(validateCardNumber(null as any)).toBe(false);
        expect(validateCardNumber(undefined as any)).toBe(false);
      });
    });
  });

  describe('validateCVV', () => {
    describe('valid CVV', () => {
      it('should accept 3-digit CVV', () => {
        expect(validateCVV('123')).toBe(true);
      });

      it('should accept 4-digit CVV (American Express)', () => {
        expect(validateCVV('1234')).toBe(true);
      });

      it('should accept CVV with leading zeros', () => {
        expect(validateCVV('001')).toBe(true);
        expect(validateCVV('0012')).toBe(true);
      });
    });

    describe('invalid CVV', () => {
      it('should reject CVV with less than 3 digits', () => {
        expect(validateCVV('12')).toBe(false);
      });

      it('should reject CVV with more than 4 digits', () => {
        expect(validateCVV('12345')).toBe(false);
      });

      it('should reject CVV with letters', () => {
        expect(validateCVV('12a')).toBe(false);
      });

      it('should reject CVV with special characters', () => {
        expect(validateCVV('12@')).toBe(false);
      });

      it('should reject empty string', () => {
        expect(validateCVV('')).toBe(false);
      });

      it('should reject null/undefined', () => {
        expect(validateCVV(null as any)).toBe(false);
        expect(validateCVV(undefined as any)).toBe(false);
      });
    });
  });

  describe('validateExpiryDate', () => {
    describe('valid expiry dates', () => {
      it('should accept future date in MM/YY format', () => {
        const futureYear = new Date().getFullYear() + 2;
        const shortYear = futureYear.toString().slice(-2);
        expect(validateExpiryDate(`12/${shortYear}`)).toBe(true);
      });

      it('should accept future date in MM/YYYY format', () => {
        const futureYear = new Date().getFullYear() + 2;
        expect(validateExpiryDate(`12/${futureYear}`)).toBe(true);
      });

      it('should accept current month and year', () => {
        const now = new Date();
        const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
        const currentYear = now.getFullYear();
        expect(validateExpiryDate(`${currentMonth}/${currentYear}`)).toBe(true);
      });

      it('should accept future month in current year', () => {
        const now = new Date();
        const futureMonth = String(now.getMonth() + 2).padStart(2, '0');
        const currentYear = now.getFullYear();
        
        // Only test if we're not in November or December
        if (now.getMonth() < 11) {
          expect(validateExpiryDate(`${futureMonth}/${currentYear}`)).toBe(true);
        }
      });
    });

    describe('invalid expiry dates', () => {
      it('should reject past year', () => {
        expect(validateExpiryDate('12/2020')).toBe(false);
      });

      it('should reject past month in current year', () => {
        const now = new Date();
        const pastMonth = String(now.getMonth()).padStart(2, '0'); // Previous month
        const currentYear = now.getFullYear();
        
        // Only test if we're not in January
        if (now.getMonth() > 0) {
          expect(validateExpiryDate(`${pastMonth}/${currentYear}`)).toBe(false);
        }
      });

      it('should reject invalid month (00)', () => {
        const futureYear = new Date().getFullYear() + 1;
        expect(validateExpiryDate(`00/${futureYear}`)).toBe(false);
      });

      it('should reject invalid month (13)', () => {
        const futureYear = new Date().getFullYear() + 1;
        expect(validateExpiryDate(`13/${futureYear}`)).toBe(false);
      });

      it('should reject invalid format (no slash)', () => {
        expect(validateExpiryDate('1225')).toBe(false);
      });

      it('should reject invalid format (single digit month)', () => {
        const futureYear = new Date().getFullYear() + 1;
        expect(validateExpiryDate(`1/${futureYear}`)).toBe(false);
      });

      it('should reject invalid format (3-digit year)', () => {
        expect(validateExpiryDate('12/202')).toBe(false);
      });

      it('should reject empty string', () => {
        expect(validateExpiryDate('')).toBe(false);
      });

      it('should reject null/undefined', () => {
        expect(validateExpiryDate(null as any)).toBe(false);
        expect(validateExpiryDate(undefined as any)).toBe(false);
      });
    });

    describe('edge cases', () => {
      it('should handle dates with extra whitespace', () => {
        const futureYear = new Date().getFullYear() + 1;
        expect(validateExpiryDate(` 12 / ${futureYear} `)).toBe(true);
      });
    });
  });
});
