/**
 * Example usage of the API client
 * This file demonstrates how to use the API client in your components
 */

import apiClient from './client';

// Example 1: User Authentication
export async function loginUser(email: string, password: string) {
  try {
    const response = await apiClient.post('/auth/login', {
      email,
      password
    });
    return response.data;
  } catch (error) {
    // Error is automatically handled by the interceptor
    // Toast notification is displayed automatically
    throw error;
  }
}

// Example 2: Search Flights
export async function searchFlights(params: {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  passengers: number;
  class: string;
}) {
  try {
    const response = await apiClient.get('/flights/search', { params });
    return response.data;
  } catch (error) {
    throw error;
  }
}

// Example 3: Lock a Seat
export async function lockSeat(seatId: string, flightId: string) {
  try {
    const response = await apiClient.post('/seats/lock', {
      seatId,
      flightId
    });
    return response.data;
  } catch (error) {
    throw error;
  }
}

// Example 4: Create Booking
export async function createBooking(bookingData: {
  flightId: string;
  seatId: string;
  lockId: string;
  passenger: {
    fullName: string;
    age: number;
    gender: string;
    passportNumber: string;
    email: string;
    phone: string;
  };
  payment: {
    method: string;
    cardNumber: string;
    cvv: string;
    expiryMonth: string;
    expiryYear: string;
    cardholderName: string;
  };
}) {
  try {
    const response = await apiClient.post('/bookings', bookingData);
    
    // Show success toast
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('toast:success', {
        detail: { message: 'Booking confirmed successfully!' }
      }));
    }
    
    return response.data;
  } catch (error) {
    throw error;
  }
}

// Example 5: Get User Bookings
export async function getUserBookings() {
  try {
    const response = await apiClient.get('/bookings');
    return response.data;
  } catch (error) {
    throw error;
  }
}

// Example 6: Get Ticket
export async function getTicket(bookingId: string) {
  try {
    const response = await apiClient.get(`/tickets/${bookingId}`);
    return response.data;
  } catch (error) {
    throw error;
  }
}

// Example 7: Download Ticket PDF
export async function downloadTicket(bookingId: string) {
  try {
    const response = await apiClient.get(`/tickets/${bookingId}/download`, {
      responseType: 'blob'
    });
    
    // Create download link
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ticket-${bookingId}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    
    return response.data;
  } catch (error) {
    throw error;
  }
}

// Example 8: Using in a React Component
/*
'use client';

import { useState } from 'react';
import { loginUser } from '@/lib/api/example-usage';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const data = await loginUser(email, password);
      // Handle success - redirect to dashboard
      window.location.href = '/dashboard';
    } catch (error) {
      // Error is already displayed via toast
      console.error('Login failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Logging in...' : 'Login'}
      </button>
    </form>
  );
}
*/
