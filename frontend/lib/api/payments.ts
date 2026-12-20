/**
 * Payment API Service
 * Handles payment validation and status checking operations
 */

import apiClient from './client';

// Types
export interface PaymentDetails {
  method: string;
  cardNumber: string;
  cvv: string;
  expiryMonth: string;
  expiryYear: string;
  cardholderName: string;
}

export interface PaymentValidationResponse {
  valid: boolean;
  errors: Array<{
    field: string;
    message: string;
  }>;
}

export interface PaymentStatus {
  id: string;
  userId: string;
  amount: number;
  paymentMethod: string;
  transactionId: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  cardLastFour?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Validate payment details without processing
 */
export async function validatePayment(paymentDetails: PaymentDetails): Promise<PaymentValidationResponse> {
  const response = await apiClient.post('/payments/validate', paymentDetails);
  return response.data;
}

/**
 * Get payment status by transaction ID
 */
export async function getPaymentStatus(transactionId: string): Promise<PaymentStatus> {
  const response = await apiClient.get(`/payments/${transactionId}`);
  return response.data;
}
