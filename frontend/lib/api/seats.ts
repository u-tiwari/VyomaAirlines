/**
 * Seat API Service
 * Handles seat locking and release operations
 */

import apiClient from './client';

// Types
export interface SeatLockResponse {
  success: boolean;
  lockId: string;
  expiresAt: string;
}

export interface SeatLockStatusResponse {
  active: boolean;
  expiresAt: string;
  remainingSeconds: number;
}

/**
 * Lock a seat for the current user
 * Creates a 5-minute temporary lock on the seat
 */
export async function lockSeat(seatId: string, flightId: string): Promise<SeatLockResponse> {
  const response = await apiClient.post('/seats/lock', {
    seatId,
    flightId,
  });
  
  return response.data;
}

/**
 * Release a seat lock manually
 */
export async function releaseSeatLock(lockId: string): Promise<{ success: boolean }> {
  const response = await apiClient.delete(`/seats/lock/${lockId}`);
  return response.data;
}

/**
 * Check the status of a seat lock
 */
export async function getSeatLockStatus(lockId: string): Promise<SeatLockStatusResponse> {
  const response = await apiClient.get(`/seats/lock/${lockId}/status`);
  return response.data;
}
