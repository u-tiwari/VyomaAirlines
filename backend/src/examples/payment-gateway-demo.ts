/**
 * Payment Gateway Simulation Demo
 * 
 * This file demonstrates how to use the payment gateway simulation functions.
 * Run with: npx ts-node src/examples/payment-gateway-demo.ts
 */

import { processPayment, generateTransactionId, PaymentDetails } from '../utils/payment';

async function demonstratePaymentGateway() {
  console.log('=== Payment Gateway Simulation Demo ===\n');

  // Example 1: Successful payment
  console.log('1. Processing valid payment...');
  const validPayment: PaymentDetails = {
    cardNumber: '4532015112830366',
    cvv: '123',
    expiryDate: '12/2027',
    amount: 299.99,
    cardholderName: 'John Doe'
  };

  const result1 = await processPayment(validPayment);
  console.log('Result:', {
    success: result1.success,
    transactionId: result1.transactionId,
    message: result1.message,
    timestamp: result1.timestamp.toISOString()
  });
  console.log();

  // Example 2: Invalid card number
  console.log('2. Processing payment with invalid card number...');
  const invalidCardPayment: PaymentDetails = {
    cardNumber: '1234567890123456',
    cvv: '123',
    expiryDate: '12/2027',
    amount: 299.99,
    cardholderName: 'Jane Smith'
  };

  const result2 = await processPayment(invalidCardPayment);
  console.log('Result:', {
    success: result2.success,
    transactionId: result2.transactionId,
    message: result2.message,
    timestamp: result2.timestamp.toISOString()
  });
  console.log();

  // Example 3: Expired card
  console.log('3. Processing payment with expired card...');
  const expiredCardPayment: PaymentDetails = {
    cardNumber: '4532015112830366',
    cvv: '123',
    expiryDate: '12/2020',
    amount: 299.99,
    cardholderName: 'Bob Johnson'
  };

  const result3 = await processPayment(expiredCardPayment);
  console.log('Result:', {
    success: result3.success,
    transactionId: result3.transactionId,
    message: result3.message,
    timestamp: result3.timestamp.toISOString()
  });
  console.log();

  // Example 4: Invalid amount
  console.log('4. Processing payment with invalid amount...');
  const invalidAmountPayment: PaymentDetails = {
    cardNumber: '4532015112830366',
    cvv: '123',
    expiryDate: '12/2027',
    amount: 0,
    cardholderName: 'Alice Williams'
  };

  const result4 = await processPayment(invalidAmountPayment);
  console.log('Result:', {
    success: result4.success,
    transactionId: result4.transactionId,
    message: result4.message,
    timestamp: result4.timestamp.toISOString()
  });
  console.log();

  // Example 5: Generate transaction IDs
  console.log('5. Generating unique transaction IDs...');
  const txnId1 = generateTransactionId();
  const txnId2 = generateTransactionId();
  const txnId3 = generateTransactionId();
  console.log('Transaction ID 1:', txnId1);
  console.log('Transaction ID 2:', txnId2);
  console.log('Transaction ID 3:', txnId3);
  console.log('All unique:', txnId1 !== txnId2 && txnId2 !== txnId3 && txnId1 !== txnId3);
  console.log();

  console.log('=== Demo Complete ===');
}

// Run the demo
demonstratePaymentGateway().catch(console.error);
