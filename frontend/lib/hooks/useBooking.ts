'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Flight, Seat } from '@/lib/api/flights';
import type { PassengerInfo, PaymentInfo } from '@/lib/api/bookings';

/**
 * Booking state interface
 * Represents the complete state of a booking flow
 */
export interface BookingState {
  // Step 1: Flight selection
  selectedFlight: Flight | null;
  
  // Step 2: Seat selection
  selectedSeat: Seat | null;
  seatLockId: string | null;
  seatLockExpiresAt: string | null;
  
  // Step 3: Passenger information
  passengerInfo: PassengerInfo | null;
  
  // Step 4: Payment information
  paymentInfo: PaymentInfo | null;
  
  // Booking result
  bookingId: string | null;
  ticketId: string | null;
}

/**
 * Initial empty booking state
 */
const initialState: BookingState = {
  selectedFlight: null,
  selectedSeat: null,
  seatLockId: null,
  seatLockExpiresAt: null,
  passengerInfo: null,
  paymentInfo: null,
  bookingId: null,
  ticketId: null,
};

/**
 * Session storage key for persisting booking state
 */
const STORAGE_KEY = 'airline_booking_state';

/**
 * useBooking Hook
 * 
 * Manages the complete booking flow state across multiple pages:
 * 1. Flight selection
 * 2. Seat selection (with lock management)
 * 3. Passenger information entry
 * 4. Payment processing
 * 5. Booking confirmation
 * 
 * Features:
 * - Persists state to sessionStorage to survive page refreshes
 * - Provides functions to update each step
 * - Validates that required data exists before allowing progression
 * - Clears state when booking is complete or user cancels
 * 
 * Requirements: 6.1-13.4
 */
export function useBooking() {
  const [bookingState, setBookingState] = useState<BookingState>(initialState);
  const [isLoaded, setIsLoaded] = useState(false);

  /**
   * Load booking state from sessionStorage on mount
   */
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as BookingState;
        setBookingState(parsed);
      }
    } catch (error) {
      console.error('Failed to load booking state from sessionStorage:', error);
      // If parsing fails, clear the corrupted data
      sessionStorage.removeItem(STORAGE_KEY);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  /**
   * Persist booking state to sessionStorage whenever it changes
   */
  useEffect(() => {
    if (!isLoaded) return; // Don't save until initial load is complete
    
    if (typeof window === 'undefined') return;
    
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(bookingState));
    } catch (error) {
      console.error('Failed to save booking state to sessionStorage:', error);
    }
  }, [bookingState, isLoaded]);

  /**
   * Set the selected flight (Step 1)
   */
  const setFlight = useCallback((flight: Flight | null) => {
    setBookingState(prev => ({
      ...prev,
      selectedFlight: flight,
      // Clear subsequent steps when flight changes
      selectedSeat: null,
      seatLockId: null,
      seatLockExpiresAt: null,
      passengerInfo: null,
      paymentInfo: null,
      bookingId: null,
      ticketId: null,
    }));
  }, []);

  /**
   * Set the selected seat and lock information (Step 2)
   */
  const setSeat = useCallback((
    seat: Seat | null,
    lockId: string | null = null,
    lockExpiresAt: string | null = null
  ) => {
    setBookingState(prev => ({
      ...prev,
      selectedSeat: seat,
      seatLockId: lockId,
      seatLockExpiresAt: lockExpiresAt,
      // Clear subsequent steps when seat changes
      passengerInfo: null,
      paymentInfo: null,
      bookingId: null,
      ticketId: null,
    }));
  }, []);

  /**
   * Set passenger information (Step 3)
   */
  const setPassenger = useCallback((passenger: PassengerInfo | null) => {
    setBookingState(prev => ({
      ...prev,
      passengerInfo: passenger,
      // Clear subsequent steps when passenger info changes
      paymentInfo: null,
      bookingId: null,
      ticketId: null,
    }));
  }, []);

  /**
   * Set payment information (Step 4)
   * Note: Payment info is typically not persisted for security reasons
   */
  const setPayment = useCallback((payment: PaymentInfo | null) => {
    setBookingState(prev => ({
      ...prev,
      paymentInfo: payment,
    }));
  }, []);

  /**
   * Set booking result after successful payment (Step 5)
   */
  const setBookingResult = useCallback((bookingId: string, ticketId: string) => {
    setBookingState(prev => ({
      ...prev,
      bookingId,
      ticketId,
    }));
  }, []);

  /**
   * Clear all booking state (on completion or cancellation)
   */
  const clearBooking = useCallback(() => {
    setBookingState(initialState);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  /**
   * Check if user can proceed to seat selection
   */
  const canProceedToSeats = useCallback(() => {
    return bookingState.selectedFlight !== null;
  }, [bookingState.selectedFlight]);

  /**
   * Check if user can proceed to passenger information
   */
  const canProceedToPassenger = useCallback(() => {
    return (
      bookingState.selectedFlight !== null &&
      bookingState.selectedSeat !== null &&
      bookingState.seatLockId !== null
    );
  }, [bookingState.selectedFlight, bookingState.selectedSeat, bookingState.seatLockId]);

  /**
   * Check if user can proceed to payment
   */
  const canProceedToPayment = useCallback(() => {
    return (
      bookingState.selectedFlight !== null &&
      bookingState.selectedSeat !== null &&
      bookingState.seatLockId !== null &&
      bookingState.passengerInfo !== null
    );
  }, [
    bookingState.selectedFlight,
    bookingState.selectedSeat,
    bookingState.seatLockId,
    bookingState.passengerInfo,
  ]);

  /**
   * Check if seat lock is still valid (not expired)
   */
  const isSeatLockValid = useCallback(() => {
    if (!bookingState.seatLockExpiresAt) return false;
    
    const expiryTime = new Date(bookingState.seatLockExpiresAt).getTime();
    const now = Date.now();
    
    return expiryTime > now;
  }, [bookingState.seatLockExpiresAt]);

  /**
   * Get remaining seconds until seat lock expires
   */
  const getSeatLockRemainingSeconds = useCallback(() => {
    if (!bookingState.seatLockExpiresAt) return 0;
    
    const expiryTime = new Date(bookingState.seatLockExpiresAt).getTime();
    const now = Date.now();
    const remaining = Math.max(0, Math.floor((expiryTime - now) / 1000));
    
    return remaining;
  }, [bookingState.seatLockExpiresAt]);

  return {
    // State
    bookingState,
    isLoaded,
    
    // Setters for each step
    setFlight,
    setSelectedFlight: setFlight, // Alias for consistency
    setSeat,
    setPassenger,
    setPayment,
    setBookingResult,
    
    // Actions
    clearBooking,
    
    // Validation helpers
    canProceedToSeats,
    canProceedToPassenger,
    canProceedToPayment,
    isSeatLockValid,
    getSeatLockRemainingSeconds,
  };
}
