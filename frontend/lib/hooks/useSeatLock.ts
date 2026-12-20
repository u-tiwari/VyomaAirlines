'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { lockSeat, releaseSeatLock, getSeatLockStatus } from '@/lib/api/seats';

/**
 * Seat lock state interface
 */
export interface SeatLockState {
  lockId: string | null;
  expiresAt: string | null;
  remainingSeconds: number;
  isActive: boolean;
  isLoading: boolean;
  error: string | null;
}

/**
 * useSeatLock Hook
 * 
 * Manages seat lock state for the booking flow:
 * - Creates seat locks via API
 * - Maintains countdown timer
 * - Auto-releases on expiration
 * - Provides manual release function
 * - Handles lock status checks
 * 
 * Features:
 * - Real-time countdown (updates every second)
 * - Automatic cleanup on expiration
 * - Error handling for API calls
 * - Loading states for async operations
 * - Prevents memory leaks with cleanup
 * 
 * Requirements: 7.6, 7.7, 8.1, 8.3
 * 
 * @example
 * ```typescript
 * const {
 *   lockState,
 *   createLock,
 *   releaseLock,
 *   checkStatus
 * } = useSeatLock({
 *   onExpire: () => {
 *     console.log('Lock expired!');
 *     router.push('/flights/search');
 *   }
 * });
 * 
 * // Create a lock
 * await createLock(seatId, flightId);
 * 
 * // Release manually
 * await releaseLock();
 * ```
 */
export function useSeatLock(options?: {
  onExpire?: () => void;
  onError?: (error: string) => void;
}) {
  const [lockState, setLockState] = useState<SeatLockState>({
    lockId: null,
    expiresAt: null,
    remainingSeconds: 0,
    isActive: false,
    isLoading: false,
    error: null,
  });

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const onExpireRef = useRef(options?.onExpire);
  const onErrorRef = useRef(options?.onError);

  // Update refs when callbacks change
  useEffect(() => {
    onExpireRef.current = options?.onExpire;
    onErrorRef.current = options?.onError;
  }, [options?.onExpire, options?.onError]);

  /**
   * Calculate remaining seconds until expiration
   */
  const calculateRemainingSeconds = useCallback((expiresAt: string): number => {
    const now = Date.now();
    const expiry = new Date(expiresAt).getTime();
    const remaining = Math.max(0, Math.floor((expiry - now) / 1000));
    return remaining;
  }, []);

  /**
   * Start the countdown timer
   */
  const startTimer = useCallback((expiresAt: string) => {
    // Clear any existing timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    // Update immediately
    const remaining = calculateRemainingSeconds(expiresAt);
    setLockState(prev => ({
      ...prev,
      remainingSeconds: remaining,
      isActive: remaining > 0,
    }));

    // Set up interval to update every second
    timerRef.current = setInterval(() => {
      const remaining = calculateRemainingSeconds(expiresAt);
      
      setLockState(prev => ({
        ...prev,
        remainingSeconds: remaining,
        isActive: remaining > 0,
      }));

      // Handle expiration
      if (remaining === 0) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }

        // Clear lock state
        setLockState(prev => ({
          ...prev,
          lockId: null,
          expiresAt: null,
          isActive: false,
        }));

        // Call onExpire callback
        if (onExpireRef.current) {
          onExpireRef.current();
        }
      }
    }, 1000);
  }, [calculateRemainingSeconds]);

  /**
   * Stop the countdown timer
   */
  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  /**
   * Create a new seat lock
   * 
   * @param seatId - The ID of the seat to lock
   * @param flightId - The ID of the flight
   * @returns Promise resolving to lock details or null on error
   */
  const createLock = useCallback(async (
    seatId: string,
    flightId: string
  ): Promise<{ lockId: string; expiresAt: string } | null> => {
    try {
      setLockState(prev => ({
        ...prev,
        isLoading: true,
        error: null,
      }));

      const response = await lockSeat(seatId, flightId);

      if (response.success) {
        setLockState(prev => ({
          ...prev,
          lockId: response.lockId,
          expiresAt: response.expiresAt,
          isActive: true,
          isLoading: false,
          error: null,
        }));

        // Start countdown timer
        startTimer(response.expiresAt);

        return {
          lockId: response.lockId,
          expiresAt: response.expiresAt,
        };
      } else {
        throw new Error('Failed to create seat lock');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to lock seat';
      
      setLockState(prev => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
      }));

      if (onErrorRef.current) {
        onErrorRef.current(errorMessage);
      }

      return null;
    }
  }, [startTimer]);

  /**
   * Release the current seat lock manually
   * 
   * @returns Promise resolving to true on success, false on error
   */
  const releaseLock = useCallback(async (): Promise<boolean> => {
    if (!lockState.lockId) {
      return false;
    }

    try {
      setLockState(prev => ({
        ...prev,
        isLoading: true,
        error: null,
      }));

      const response = await releaseSeatLock(lockState.lockId);

      if (response.success) {
        // Stop timer
        stopTimer();

        // Clear lock state
        setLockState({
          lockId: null,
          expiresAt: null,
          remainingSeconds: 0,
          isActive: false,
          isLoading: false,
          error: null,
        });

        return true;
      } else {
        throw new Error('Failed to release seat lock');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to release lock';
      
      setLockState(prev => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
      }));

      if (onErrorRef.current) {
        onErrorRef.current(errorMessage);
      }

      return false;
    }
  }, [lockState.lockId, stopTimer]);

  /**
   * Check the status of the current seat lock
   * 
   * @returns Promise resolving to lock status or null on error
   */
  const checkStatus = useCallback(async (): Promise<{
    active: boolean;
    expiresAt: string;
    remainingSeconds: number;
  } | null> => {
    if (!lockState.lockId) {
      return null;
    }

    try {
      const status = await getSeatLockStatus(lockState.lockId);

      // Update state with fresh data from server
      if (status.active) {
        setLockState(prev => ({
          ...prev,
          expiresAt: status.expiresAt,
          remainingSeconds: status.remainingSeconds,
          isActive: true,
        }));

        // Restart timer with updated expiration
        startTimer(status.expiresAt);
      } else {
        // Lock is no longer active on server
        stopTimer();
        setLockState({
          lockId: null,
          expiresAt: null,
          remainingSeconds: 0,
          isActive: false,
          isLoading: false,
          error: null,
        });
      }

      return status;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to check lock status';
      
      setLockState(prev => ({
        ...prev,
        error: errorMessage,
      }));

      if (onErrorRef.current) {
        onErrorRef.current(errorMessage);
      }

      return null;
    }
  }, [lockState.lockId, startTimer, stopTimer]);

  /**
   * Clear any error state
   */
  const clearError = useCallback(() => {
    setLockState(prev => ({
      ...prev,
      error: null,
    }));
  }, []);

  /**
   * Cleanup timer on unmount
   */
  useEffect(() => {
    return () => {
      stopTimer();
    };
  }, [stopTimer]);

  return {
    lockState,
    createLock,
    releaseLock,
    checkStatus,
    clearError,
  };
}
