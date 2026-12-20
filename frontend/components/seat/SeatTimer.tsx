'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface SeatTimerProps {
  expiresAt: string | null;
  onExpire?: () => void;
}

/**
 * SeatTimer Component
 * 
 * Displays a countdown timer showing the remaining time for a seat lock.
 * The timer updates every second and shows a warning when less than 1 minute remains.
 * When the timer expires, it redirects to the search page with an error message.
 * 
 * Features:
 * - Real-time countdown display (MM:SS format)
 * - Warning state when < 1 minute remaining
 * - Automatic redirect on expiration
 * - Error toast notification on expiration
 * 
 * Requirements: 7.6, 7.7, 16.1
 */
export default function SeatTimer({ expiresAt, onExpire }: SeatTimerProps) {
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!expiresAt) {
      setRemainingSeconds(null);
      return;
    }

    // Calculate initial remaining time
    const calculateRemaining = () => {
      const now = Date.now();
      const expiry = new Date(expiresAt).getTime();
      const remaining = Math.max(0, Math.floor((expiry - now) / 1000));
      return remaining;
    };

    // Set initial value
    setRemainingSeconds(calculateRemaining());

    // Update every second
    const interval = setInterval(() => {
      const remaining = calculateRemaining();
      setRemainingSeconds(remaining);

      // Handle expiration
      if (remaining === 0) {
        clearInterval(interval);
        
        // Show error toast
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('toast:error', {
            detail: { message: 'Your seat lock has expired. Please select a seat again.' }
          }));
        }

        // Call onExpire callback if provided
        if (onExpire) {
          onExpire();
        }

        // Redirect to search page after a short delay
        setTimeout(() => {
          router.push('/flights/search');
        }, 2000);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt, router, onExpire]);

  // Don't render if no expiration time
  if (remainingSeconds === null) {
    return null;
  }

  // Format time as MM:SS
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const timeString = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  // Determine if warning should be shown (< 1 minute)
  const isWarning = remainingSeconds < 60;

  return (
    <div
      className={`
        inline-flex items-center gap-3 px-6 py-3 rounded-lg
        transition-all duration-300
        ${isWarning 
          ? 'bg-red-500/20 border-2 border-red-500 animate-pulse' 
          : 'bg-blue-500/20 border-2 border-blue-500'
        }
      `}
    >
      {/* Timer icon */}
      <div className="text-2xl">
        {isWarning ? '⚠️' : '⏱️'}
      </div>

      {/* Timer content */}
      <div className="flex flex-col">
        <span className="text-xs font-medium text-gray-300 uppercase tracking-wide">
          {isWarning ? 'Hurry! Time Running Out' : 'Seat Reserved'}
        </span>
        <span
          className={`
            text-2xl font-bold tabular-nums
            ${isWarning ? 'text-red-400' : 'text-blue-400'}
          `}
        >
          {timeString}
        </span>
      </div>

      {/* Warning message */}
      {isWarning && (
        <div className="ml-2 text-xs text-red-300 max-w-xs">
          Complete your booking soon or your seat will be released!
        </div>
      )}
    </div>
  );
}
