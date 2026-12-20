import { processPayment, generateTransactionId, PaymentDetails } from '../../src/utils/payment';

describe('Payment Gateway Simulation', () => {
  describe('generateTransactionId', () => {
    it('should generate transaction ID in correct format', () => {
      const txnId = generateTransactionId();
      expect(txnId).toMatch(/^TXN-\d+-[A-Z0-9]+$/);
    });

    it('should generate unique transaction IDs', () => {
      const txnId1 = generateTransactionId();
      const txnId2 = generateTransactionId();
      expect(txnId1).not.toBe(txnId2);
    });

    it('should include timestamp in transaction ID', () => {
      const txnId = generateTransactionId();
      const parts = txnId.split('-');
      expect(parts[0]).toBe('TXN');
      expect(parts[1]).toMatch(/^\d+$/);
      expect(parseInt(parts[1])).toBeGreaterThan(0);
    });
  });

  describe('processPayment', () => {
    // Use a future date that won't expire soon
    const futureYear = new Date().getFullYear() + 2;
    const validPaymentDetails: PaymentDetails = {
      cardNumber: '4532015112830366',
      cvv: '123',
      expiryDate: `12/${futureYear}`,
      amount: 299.99,
      cardholderName: 'John Doe'
    };

    describe('successful payments', () => {
      it('should process valid payment successfully', async () => {
        const result = await processPayment(validPaymentDetails);
        
        expect(result.success).toBe(true);
        expect(result.transactionId).toMatch(/^TXN-\d+-[A-Z0-9]+$/);
        expect(result.message).toBe('Payment processed successfully.');
        expect(result.timestamp).toBeInstanceOf(Date);
      });

      it('should accept payment with 4-digit CVV', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          cvv: '1234'
        });
        
        expect(result.success).toBe(true);
      });

      it('should accept payment with card number containing spaces', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          cardNumber: '4532 0151 1283 0366'
        });
        
        expect(result.success).toBe(true);
      });

      it('should accept payment with card number containing dashes', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          cardNumber: '4532-0151-1283-0366'
        });
        
        expect(result.success).toBe(true);
      });

      it('should simulate realistic processing delay', async () => {
        const startTime = Date.now();
        await processPayment(validPaymentDetails);
        const endTime = Date.now();
        const duration = endTime - startTime;
        
        // Should take between 1-2 seconds (1000-2000ms)
        expect(duration).toBeGreaterThanOrEqual(1000);
        expect(duration).toBeLessThan(2100); // Allow small buffer
      });
    });

    describe('failed payments - invalid amount', () => {
      it('should reject payment with zero amount', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          amount: 0
        });
        
        expect(result.success).toBe(false);
        expect(result.message).toContain('Invalid payment amount');
        expect(result.transactionId).toMatch(/^TXN-\d+-[A-Z0-9]+$/);
      });

      it('should reject payment with negative amount', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          amount: -100
        });
        
        expect(result.success).toBe(false);
        expect(result.message).toContain('Invalid payment amount');
      });
    });

    describe('failed payments - invalid cardholder name', () => {
      it('should reject payment with empty cardholder name', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          cardholderName: ''
        });
        
        expect(result.success).toBe(false);
        expect(result.message).toContain('Cardholder name is required');
      });

      it('should reject payment with whitespace-only cardholder name', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          cardholderName: '   '
        });
        
        expect(result.success).toBe(false);
        expect(result.message).toContain('Cardholder name is required');
      });
    });

    describe('failed payments - invalid card number', () => {
      it('should reject payment with invalid card number (Luhn check fails)', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          cardNumber: '1234567890123456'
        });
        
        expect(result.success).toBe(false);
        expect(result.message).toContain('Invalid card number');
      });

      it('should reject payment with card number containing letters', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          cardNumber: '4532015112830abc'
        });
        
        expect(result.success).toBe(false);
        expect(result.message).toContain('Invalid card number');
      });

      it('should reject payment with too short card number', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          cardNumber: '123456789012'
        });
        
        expect(result.success).toBe(false);
        expect(result.message).toContain('Invalid card number');
      });
    });

    describe('failed payments - invalid CVV', () => {
      it('should reject payment with too short CVV', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          cvv: '12'
        });
        
        expect(result.success).toBe(false);
        expect(result.message).toContain('Invalid CVV');
      });

      it('should reject payment with too long CVV', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          cvv: '12345'
        });
        
        expect(result.success).toBe(false);
        expect(result.message).toContain('Invalid CVV');
      });

      it('should reject payment with non-numeric CVV', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          cvv: '12a'
        });
        
        expect(result.success).toBe(false);
        expect(result.message).toContain('Invalid CVV');
      });
    });

    describe('failed payments - invalid expiry date', () => {
      it('should reject payment with expired card', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          expiryDate: '12/2020'
        });
        
        expect(result.success).toBe(false);
        expect(result.message).toContain('Invalid or expired card');
      });

      it('should reject payment with invalid month', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          expiryDate: '13/2025'
        });
        
        expect(result.success).toBe(false);
        expect(result.message).toContain('Invalid or expired card');
      });

      it('should reject payment with invalid format', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          expiryDate: '1225'
        });
        
        expect(result.success).toBe(false);
        expect(result.message).toContain('Invalid or expired card');
      });
    });

    describe('transaction ID generation', () => {
      it('should generate unique transaction IDs for each payment attempt', async () => {
        const result1 = await processPayment(validPaymentDetails);
        const result2 = await processPayment(validPaymentDetails);
        
        expect(result1.transactionId).not.toBe(result2.transactionId);
      });

      it('should generate transaction ID even for failed payments', async () => {
        const result = await processPayment({
          ...validPaymentDetails,
          amount: 0
        });
        
        expect(result.success).toBe(false);
        expect(result.transactionId).toMatch(/^TXN-\d+-[A-Z0-9]+$/);
      });
    });

    describe('timestamp', () => {
      it('should include current timestamp in result', async () => {
        const beforeTime = new Date();
        const result = await processPayment(validPaymentDetails);
        const afterTime = new Date();
        
        expect(result.timestamp.getTime()).toBeGreaterThanOrEqual(beforeTime.getTime());
        expect(result.timestamp.getTime()).toBeLessThanOrEqual(afterTime.getTime());
      });
    });
  });
});
