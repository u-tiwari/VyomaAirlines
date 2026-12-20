/**
 * useSeatLock Hook - Example Usage
 * 
 * This file demonstrates various ways to use the useSeatLock hook
 * for managing seat locks in the booking flow.
 */

'use client';

import { useRouter } from 'next/navigation';
import { useSeatLock } from './useSeatLock';
import { useBooking } from './useBooking';

/**
 * Example 1: Basic Usage in Seat Selection Page
 * 
 * This example shows how to use the hook to create and manage
 * a seat lock with automatic expiration handling.
 */
export function BasicSeatLockExample() {
  const router = useRouter();
  const { setSeat } = useBooking();

  const {
    lockState,
    createLock,
    releaseLock,
    clearError,
  } = useSeatLock({
    onExpire: () => {
      // Called when the 5-minute timer expires
      console.log('Seat lock expired!');
      
      // Clear seat from booking state
      setSeat(null, null, null);
      
      // Show error message and redirect
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('toast:error', {
          detail: { message: 'Your seat lock has expired. Please select again.' }
        }));
      }
      router.push('/flights/search');
    },
    onError: (error) => {
      // Called when any API operation fails
      console.error('Seat lock error:', error);
      
      // Show error toast
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('toast:error', {
          detail: { message: error }
        }));
      }
    },
  });

  const handleSeatClick = async (seatId: string, flightId: string) => {
    // Create a lock for the selected seat
    const result = await createLock(seatId, flightId);
    
    if (result) {
      console.log('Lock created successfully!');
      console.log('Lock ID:', result.lockId);
      console.log('Expires at:', result.expiresAt);
      
      // Update booking state with lock info
      // (You would also pass the seat object here)
      setSeat(null, result.lockId, result.expiresAt);
    }
  };

  const handleCancel = async () => {
    // Manually release the lock
    const success = await releaseLock();
    
    if (success) {
      console.log('Lock released successfully!');
      setSeat(null, null, null);
      router.push('/flights/search');
    }
  };

  return (
    <div>
      {/* Display lock status */}
      {lockState.isActive && (
        <div className="bg-blue-500/20 p-4 rounded-lg">
          <p className="text-white">
            Time remaining: {Math.floor(lockState.remainingSeconds / 60)}:
            {(lockState.remainingSeconds % 60).toString().padStart(2, '0')}
          </p>
        </div>
      )}

      {/* Loading indicator */}
      {lockState.isLoading && (
        <div className="text-gray-400">Processing...</div>
      )}

      {/* Error display */}
      {lockState.error && (
        <div className="bg-red-500/20 p-4 rounded-lg">
          <p className="text-red-400">{lockState.error}</p>
          <button
            onClick={clearError}
            className="mt-2 text-sm text-red-300 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-4">
        <button
          onClick={() => handleSeatClick('seat-123', 'flight-456')}
          disabled={lockState.isLoading || lockState.isActive}
          className="px-4 py-2 bg-blue-600 text-white rounded"
        >
          Select Seat
        </button>

        {lockState.isActive && (
          <button
            onClick={handleCancel}
            disabled={lockState.isLoading}
            className="px-4 py-2 bg-red-600 text-white rounded"
          >
            Cancel & Release Lock
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Example 2: Integration with SeatMap Component
 * 
 * This example shows how to integrate the hook with a seat map
 * component for a complete seat selection experience.
 */
export function SeatMapIntegrationExample() {
  const router = useRouter();
  const { bookingState, setSeat } = useBooking();

  const { lockState, createLock, releaseLock } = useSeatLock({
    onExpire: () => {
      setSeat(null, null, null);
      router.push('/flights/search');
    },
  });

  const handleSeatSelect = async (seat: any) => {
    // If there's an existing lock, release it first
    if (lockState.isActive && lockState.lockId) {
      await releaseLock();
    }

    // Create new lock for the selected seat
    const result = await createLock(seat.id, bookingState.selectedFlight!.id);

    if (result) {
      // Update booking state with seat and lock info
      setSeat(seat, result.lockId, result.expiresAt);

      // Show success message
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('toast:success', {
          detail: { message: `Seat ${seat.seatNumber} locked for 5 minutes.` }
        }));
      }
    }
  };

  return (
    <div>
      {/* Timer display */}
      {lockState.isActive && (
        <div className="mb-4 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/20 rounded-lg">
            <span className="text-blue-400 font-semibold">
              ⏱️ {Math.floor(lockState.remainingSeconds / 60)}:
              {(lockState.remainingSeconds % 60).toString().padStart(2, '0')}
            </span>
          </div>
        </div>
      )}

      {/* Seat map would go here */}
      <div className="grid grid-cols-6 gap-2">
        {/* Example seats */}
        {['1A', '1B', '1C', '1D', '1E', '1F'].map((seatNumber) => (
          <button
            key={seatNumber}
            onClick={() => handleSeatSelect({ id: seatNumber, seatNumber })}
            disabled={lockState.isLoading}
            className="w-12 h-12 bg-green-500 hover:bg-green-600 rounded text-white"
          >
            {seatNumber}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Example 3: Checking Lock Status
 * 
 * This example shows how to check the status of an existing lock
 * from the server, useful for syncing state after page refresh.
 */
export function LockStatusCheckExample() {
  const { lockState, checkStatus } = useSeatLock();

  const handleCheckStatus = async () => {
    const status = await checkStatus();

    if (status) {
      console.log('Lock is active:', status.active);
      console.log('Expires at:', status.expiresAt);
      console.log('Remaining seconds:', status.remainingSeconds);
    } else {
      console.log('No active lock or check failed');
    }
  };

  return (
    <div>
      {lockState.isActive && (
        <div>
          <p>Lock ID: {lockState.lockId}</p>
          <p>Expires at: {lockState.expiresAt}</p>
          <p>Remaining: {lockState.remainingSeconds}s</p>

          <button
            onClick={handleCheckStatus}
            className="mt-2 px-4 py-2 bg-gray-600 text-white rounded"
          >
            Refresh Status from Server
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Example 4: Warning When Time is Running Out
 * 
 * This example shows how to display a warning when the lock
 * is about to expire (less than 1 minute remaining).
 */
export function LockWarningExample() {
  const { lockState } = useSeatLock({
    onExpire: () => {
      console.log('Lock expired!');
    },
  });

  const isWarning = lockState.remainingSeconds > 0 && lockState.remainingSeconds < 60;

  return (
    <div>
      {lockState.isActive && (
        <div
          className={`
            p-4 rounded-lg border-2 transition-all
            ${isWarning
              ? 'bg-red-500/20 border-red-500 animate-pulse'
              : 'bg-blue-500/20 border-blue-500'
            }
          `}
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">
              {isWarning ? '⚠️' : '⏱️'}
            </span>
            <div>
              <p className="text-white font-semibold">
                {isWarning ? 'Hurry! Time Running Out' : 'Seat Reserved'}
              </p>
              <p className={isWarning ? 'text-red-400' : 'text-blue-400'}>
                {Math.floor(lockState.remainingSeconds / 60)}:
                {(lockState.remainingSeconds % 60).toString().padStart(2, '0')}
              </p>
            </div>
          </div>

          {isWarning && (
            <p className="mt-2 text-sm text-red-300">
              Complete your booking soon or your seat will be released!
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Example 5: Complete Booking Flow Integration
 * 
 * This example shows the complete integration with the booking flow,
 * including navigation between steps and state management.
 */
export function CompleteBookingFlowExample() {
  const router = useRouter();
  const { bookingState, setSeat, canProceedToPassenger } = useBooking();

  const { lockState, createLock, releaseLock } = useSeatLock({
    onExpire: () => {
      // Clear seat and redirect
      setSeat(null, null, null);
      
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('toast:error', {
          detail: { message: 'Your seat lock has expired. Please select again.' }
        }));
      }
      
      router.push('/flights/search');
    },
    onError: (error) => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('toast:error', {
          detail: { message: error }
        }));
      }
    },
  });

  const handleSeatSelect = async (seat: any) => {
    const result = await createLock(seat.id, bookingState.selectedFlight!.id);

    if (result) {
      setSeat(seat, result.lockId, result.expiresAt);
    }
  };

  const handleContinue = () => {
    if (canProceedToPassenger()) {
      router.push('/booking/passenger');
    }
  };

  const handleCancel = async () => {
    if (lockState.isActive) {
      await releaseLock();
    }
    setSeat(null, null, null);
    router.push('/flights/search');
  };

  return (
    <div className="space-y-6">
      {/* Timer */}
      {lockState.isActive && (
        <div className="text-center">
          <div className="inline-block px-6 py-3 bg-blue-500/20 rounded-lg">
            <p className="text-sm text-gray-300">Time Remaining</p>
            <p className="text-2xl font-bold text-blue-400">
              {Math.floor(lockState.remainingSeconds / 60)}:
              {(lockState.remainingSeconds % 60).toString().padStart(2, '0')}
            </p>
          </div>
        </div>
      )}

      {/* Seat selection UI would go here */}
      <div className="bg-gray-800 p-6 rounded-lg">
        <p className="text-white mb-4">Select your seat...</p>
        {/* SeatMap component */}
      </div>

      {/* Selected seat info */}
      {bookingState.selectedSeat && (
        <div className="bg-blue-500/20 p-4 rounded-lg border-2 border-blue-500">
          <p className="text-white font-semibold">
            Selected: Seat {bookingState.selectedSeat.seatNumber}
          </p>
          <p className="text-blue-300 text-sm">
            Lock expires in {lockState.remainingSeconds} seconds
          </p>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex justify-between">
        <button
          onClick={handleCancel}
          className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg"
        >
          Cancel
        </button>

        <button
          onClick={handleContinue}
          disabled={!bookingState.selectedSeat || !lockState.isActive}
          className={`
            px-8 py-3 rounded-lg font-semibold
            ${bookingState.selectedSeat && lockState.isActive
              ? 'bg-blue-600 hover:bg-blue-700 text-white'
              : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }
          `}
        >
          Continue to Passenger Info →
        </button>
      </div>
    </div>
  );
}
