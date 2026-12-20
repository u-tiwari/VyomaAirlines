/**
 * Example usage of the useBooking hook
 * This file demonstrates how to use the booking state management hook
 * across different pages in the booking flow
 */

'use client';

import { useBooking } from './useBooking';
import { useRouter } from 'next/navigation';
import type { Flight, Seat } from '@/lib/api/flights';
import type { PassengerInfo, PaymentInfo } from '@/lib/api/bookings';

/**
 * Example 1: Flight Selection Page
 * User selects a flight from search results
 */
export function FlightSelectionExample() {
  const { setFlight, canProceedToSeats } = useBooking();
  const router = useRouter();

  const handleFlightSelect = (flight: Flight) => {
    // Store the selected flight
    setFlight(flight);
    
    // Navigate to seat selection if we can proceed
    if (canProceedToSeats()) {
      router.push(`/booking/seats?flightId=${flight.id}`);
    }
  };

  return (
    <div>
      {/* Flight cards would be rendered here */}
      <button onClick={() => handleFlightSelect({
        id: 'flight-1',
        airlineName: 'IndiGo',
        flightNumber: '6E101',
        origin: 'DEL',
        destination: 'BOM',
        departureTime: '2024-06-01T10:00:00Z',
        arrivalTime: '2024-06-01T12:15:00Z',
        duration: '2h 15m',
        price: 4500.00,
        availableSeats: 45,
      })}>
        Select Flight
      </button>
    </div>
  );
}

/**
 * Example 2: Seat Selection Page
 * User selects a seat and creates a lock
 */
export function SeatSelectionExample() {
  const { 
    bookingState, 
    setSeat, 
    canProceedToPassenger,
    isSeatLockValid,
    getSeatLockRemainingSeconds 
  } = useBooking();
  const router = useRouter();

  const handleSeatSelect = async (seat: Seat) => {
    try {
      // Call API to lock the seat
      const response = await fetch('/api/seats/lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seatId: seat.id,
          flightId: bookingState.selectedFlight?.id,
        }),
      });
      
      const data = await response.json();
      
      // Store seat with lock information
      setSeat(seat, data.lockId, data.expiresAt);
      
      // Navigate to passenger info if we can proceed
      if (canProceedToPassenger()) {
        router.push('/booking/passenger');
      }
    } catch (error) {
      console.error('Failed to lock seat:', error);
    }
  };

  // Check if lock is still valid
  const lockValid = isSeatLockValid();
  const remainingSeconds = getSeatLockRemainingSeconds();

  return (
    <div>
      {bookingState.selectedFlight && (
        <div>
          <h2>Select Seat for {bookingState.selectedFlight.flightNumber}</h2>
          
          {bookingState.selectedSeat && lockValid && (
            <div>
              <p>Seat {bookingState.selectedSeat.seatNumber} locked</p>
              <p>Time remaining: {Math.floor(remainingSeconds / 60)}:{remainingSeconds % 60}</p>
            </div>
          )}
          
          {/* Seat map would be rendered here */}
          <button onClick={() => handleSeatSelect({
            id: 'seat-1',
            seatNumber: '12A',
            class: 'economy',
            status: 'available',
          })}>
            Select Seat 12A
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Example 3: Passenger Information Page
 * User enters passenger details
 */
export function PassengerInfoExample() {
  const { 
    bookingState, 
    setPassenger, 
    canProceedToPayment 
  } = useBooking();
  const router = useRouter();

  const handleSubmit = (passengerInfo: PassengerInfo) => {
    // Store passenger information
    setPassenger(passengerInfo);
    
    // Navigate to payment if we can proceed
    if (canProceedToPayment()) {
      router.push('/booking/payment');
    }
  };

  return (
    <div>
      {bookingState.selectedFlight && bookingState.selectedSeat && (
        <div>
          <h2>Passenger Information</h2>
          <p>Flight: {bookingState.selectedFlight.flightNumber}</p>
          <p>Seat: {bookingState.selectedSeat.seatNumber}</p>
          
          {/* Passenger form would be rendered here */}
          <button onClick={() => handleSubmit({
            fullName: 'John Doe',
            age: 35,
            gender: 'male',
            passportNumber: 'AB1234567',
            email: 'john@example.com',
            phone: '+1234567890',
          })}>
            Continue to Payment
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Example 4: Payment Page
 * User enters payment details and completes booking
 */
export function PaymentExample() {
  const { 
    bookingState, 
    setPayment, 
    setBookingResult,
    clearBooking 
  } = useBooking();
  const router = useRouter();

  const handlePayment = async (paymentInfo: PaymentInfo) => {
    try {
      // Store payment info (temporarily, not persisted)
      setPayment(paymentInfo);
      
      // Call API to create booking
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flightId: bookingState.selectedFlight?.id,
          seatId: bookingState.selectedSeat?.id,
          lockId: bookingState.seatLockId,
          passenger: bookingState.passengerInfo,
          payment: paymentInfo,
        }),
      });
      
      const data = await response.json();
      
      // Store booking result
      setBookingResult(data.bookingId, data.ticketId);
      
      // Navigate to confirmation
      router.push(`/tickets/${data.bookingId}`);
    } catch (error) {
      console.error('Payment failed:', error);
    }
  };

  return (
    <div>
      {bookingState.selectedFlight && 
       bookingState.selectedSeat && 
       bookingState.passengerInfo && (
        <div>
          <h2>Payment</h2>
          <div>
            <h3>Booking Summary</h3>
            <p>Flight: {bookingState.selectedFlight.flightNumber}</p>
            <p>Seat: {bookingState.selectedSeat.seatNumber}</p>
            <p>Passenger: {bookingState.passengerInfo.fullName}</p>
            <p>Price: ₹{bookingState.selectedFlight.price.toFixed(2)}</p>
          </div>
          
          {/* Payment form would be rendered here */}
          <button onClick={() => handlePayment({
            method: 'credit_card',
            cardNumber: '4111111111111111',
            cvv: '123',
            expiryMonth: '12',
            expiryYear: '2025',
            cardholderName: 'John Doe',
          })}>
            Complete Booking
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Example 5: Booking Confirmation Page
 * Display confirmation and clear booking state
 */
export function ConfirmationExample() {
  const { bookingState, clearBooking } = useBooking();
  const router = useRouter();

  const handleViewTicket = () => {
    if (bookingState.bookingId) {
      router.push(`/tickets/${bookingState.bookingId}`);
    }
  };

  const handleNewBooking = () => {
    // Clear the booking state for a new booking
    clearBooking();
    router.push('/flights/search');
  };

  return (
    <div>
      {bookingState.bookingId && (
        <div>
          <h2>Booking Confirmed!</h2>
          <p>Booking ID: {bookingState.bookingId}</p>
          <p>Ticket ID: {bookingState.ticketId}</p>
          
          <button onClick={handleViewTicket}>
            View Ticket
          </button>
          
          <button onClick={handleNewBooking}>
            Book Another Flight
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Example 6: Cancel Booking Flow
 * User cancels the booking process
 */
export function CancelBookingExample() {
  const { clearBooking, bookingState } = useBooking();
  const router = useRouter();

  const handleCancel = async () => {
    // If there's an active seat lock, release it
    if (bookingState.seatLockId) {
      try {
        await fetch(`/api/seats/lock/${bookingState.seatLockId}`, {
          method: 'DELETE',
        });
      } catch (error) {
        console.error('Failed to release seat lock:', error);
      }
    }
    
    // Clear booking state
    clearBooking();
    
    // Navigate back to search
    router.push('/flights/search');
  };

  return (
    <button onClick={handleCancel}>
      Cancel Booking
    </button>
  );
}
