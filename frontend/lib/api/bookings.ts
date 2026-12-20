/**
 * Booking API Service
 * Handles booking creation, retrieval, and management operations
 */

import apiClient from './client';

// Types
export interface PassengerInfo {
  fullName: string;
  age: number;
  gender: string;
  passportNumber: string;
  email: string;
  phone: string;
}

export interface PaymentInfo {
  method: string;
  cardNumber: string;
  cvv: string;
  expiryMonth: string;
  expiryYear: string;
  cardholderName: string;
}

export interface CreateBookingData {
  flightId: string;
  seatId: string;
  lockId: string;
  passenger: PassengerInfo;
  payment: PaymentInfo;
}

export interface BookingResponse {
  success: boolean;
  bookingId: string;
  ticketId: string;
  transactionId: string;
}

export interface Booking {
  id: string;
  userId: string;
  flightId: string;
  seatId: string;
  paymentId: string;
  ticketId: string;
  bookingDate: string;
  passenger?: {
    name: string;
    age: number;
    gender: string;
    passport: string;
    email: string;
    phone: string;
  };
  // Fallbacks for flat schema if needed
  passengerName?: string;
  passengerAge?: number;
  passengerGender?: string;
  passengerPassport?: string;
  passengerEmail?: string;
  passengerPhone?: string;
  flight: {
    id?: string;
    airlineName: string;
    flightNumber: string;
    origin: string;
    destination: string;
    departureTime: string;
    arrivalTime: string;
  };
  seat: {
    id?: string;
    seatNumber: string;
    class?: string;
    seatClass?: string;
  };
  payment: {
    amount: number;
    transactionId: string;
    status: string;
  };
}

/**
 * Create a new booking with payment
 */
export async function createBooking(data: CreateBookingData): Promise<BookingResponse> {
  const response = await apiClient.post('/bookings', data);

  // Show success toast
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('toast:success', {
      detail: { message: 'Booking confirmed successfully!' }
    }));
  }

  return response.data;
}

/**
 * Get all bookings for the current user
 */
export async function getUserBookings(): Promise<Booking[]> {
  const response = await apiClient.get('/bookings');
  return response.data.bookings;
}

/**
 * Get detailed information about a specific booking
 */
export async function getBookingDetails(bookingId: string): Promise<Booking> {
  const response = await apiClient.get(`/bookings/${bookingId}`);
  return response.data.booking;
}
