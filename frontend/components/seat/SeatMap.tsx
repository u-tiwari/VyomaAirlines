'use client';

import { useState } from 'react';
import type { Seat, SeatLayout } from '@/lib/api/flights';
import { lockSeat } from '@/lib/api/seats';

interface SeatMapProps {
  seats: Seat[];
  layout: SeatLayout;
  flightId: string;
  selectedSeatId: string | null;
  onSeatSelect: (seat: Seat, lockId: string, expiresAt: string) => void;
  onSeatDeselect: () => void;
}

/**
 * SeatMap Component
 * 
 * Displays an interactive aircraft seat layout with color-coded seats:
 * - Green: Available seats
 * - Red: Booked seats
 * - Blue: Currently selected seat
 * - Orange: Locked by other users
 * 
 * Features:
 * - Click to select/deselect available seats
 * - Prevents selection of booked/locked seats
 * - Automatically locks seat on selection via API
 * - Real-time seat status updates
 * 
 * Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6
 */
export default function SeatMap({
  seats,
  layout,
  flightId,
  selectedSeatId,
  onSeatSelect,
  onSeatDeselect,
}: SeatMapProps) {
  const [isLocking, setIsLocking] = useState(false);

  /**
   * Handle keyboard navigation for seat selection
   */
  const handleKeyDown = (e: React.KeyboardEvent, seat: Seat) => {
    // Allow Enter or Space to select seat
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleSeatClick(seat);
    }
  };

  /**
   * Get seat status color classes
   */
  const getSeatColorClass = (seat: Seat, isSelected: boolean): string => {
    if (isSelected) {
      return 'bg-blue-500 hover:bg-blue-600 cursor-pointer'; // Blue for selected
    }
    
    switch (seat.status) {
      case 'available':
        return 'bg-green-500 hover:bg-green-600 cursor-pointer'; // Green for available
      case 'booked':
        return 'bg-red-500 cursor-not-allowed'; // Red for booked
      case 'locked':
        return 'bg-orange-500 cursor-not-allowed'; // Orange for locked
      default:
        return 'bg-gray-500 cursor-not-allowed';
    }
  };

  /**
   * Handle seat click
   */
  const handleSeatClick = async (seat: Seat) => {
    const isSelected = seat.id === selectedSeatId;

    // If clicking the currently selected seat, deselect it
    if (isSelected) {
      onSeatDeselect();
      return;
    }

    // Prevent selection of booked or locked seats
    if (seat.status === 'booked') {
      // Dispatch error toast
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('toast:error', {
          detail: { message: 'This seat is already booked. Please select another seat.' }
        }));
      }
      return;
    }

    if (seat.status === 'locked') {
      // Dispatch error toast
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('toast:error', {
          detail: { message: 'This seat is temporarily locked by another user. Please select another seat.' }
        }));
      }
      return;
    }

    // Lock the seat via API
    setIsLocking(true);
    try {
      const lockResponse = await lockSeat(seat.id, flightId);
      
      // Update parent component with selected seat and lock info
      onSeatSelect(seat, lockResponse.lockId, lockResponse.expiresAt);
      
      // Show success toast
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('toast:success', {
          detail: { message: `Seat ${seat.seatNumber} selected and locked for 5 minutes.` }
        }));
      }
    } catch (error: any) {
      // Error toast is handled by API client interceptor
      console.error('Failed to lock seat:', error);
    } finally {
      setIsLocking(false);
    }
  };

  /**
   * Create seat grid organized by rows
   */
  const createSeatGrid = () => {
    const grid: Seat[][] = [];
    
    // Group seats by row
    for (let row = 1; row <= layout.rows; row++) {
      const rowSeats: Seat[] = [];
      
      for (const column of layout.columns) {
        const seatNumber = `${row}${column}`;
        const seat = seats.find(s => s.seatNumber === seatNumber);
        
        if (seat) {
          rowSeats.push(seat);
        }
      }
      
      if (rowSeats.length > 0) {
        grid.push(rowSeats);
      }
    }
    
    return grid;
  };

  const seatGrid = createSeatGrid();

  return (
    <div className="w-full max-w-4xl mx-auto px-2 sm:px-4">
      {/* Aircraft front indicator */}
      <div className="text-center mb-4 sm:mb-6">
        <div className="inline-block px-4 sm:px-6 py-2 bg-gray-700 rounded-t-full">
          <span className="text-xs sm:text-sm font-semibold text-gray-300" aria-label="Front of aircraft">✈ Front of Aircraft</span>
        </div>
      </div>

      {/* Seat grid */}
      <div className="space-y-1 sm:space-y-2 overflow-x-auto" role="grid" aria-label="Aircraft seat map">
        {seatGrid.map((row, rowIndex) => {
          const rowNumber = rowIndex + 1;
          
          return (
            <div key={rowNumber} className="flex items-center justify-center gap-1 sm:gap-2 min-w-max" role="row" aria-label={`Row ${rowNumber}`}>
              {/* Row number (left) */}
              <div className="w-6 sm:w-8 text-center text-xs sm:text-sm font-semibold text-gray-400" aria-hidden="true">
                {rowNumber}
              </div>

              {/* Seats with aisles */}
              <div className="flex gap-1 sm:gap-2">
                {row.map((seat, seatIndex) => {
                  const isSelected = seat.id === selectedSeatId;
                  const isAisle = layout.aisles.includes(seatIndex);
                  const isDisabled = isLocking || seat.status === 'booked' || seat.status === 'locked';
                  
                  return (
                    <div key={seat.id} className="flex gap-1 sm:gap-2">
                      {/* Seat button */}
                      <button
                        onClick={() => handleSeatClick(seat)}
                        onKeyDown={(e) => handleKeyDown(e, seat)}
                        disabled={isDisabled}
                        className={`
                          w-10 h-10 sm:w-12 sm:h-12 rounded-lg font-semibold text-xs text-white
                          transition-all duration-200
                          ${getSeatColorClass(seat, isSelected)}
                          ${isLocking ? 'opacity-50' : ''}
                          disabled:opacity-70
                          focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-gray-900
                          min-w-[44px] min-h-[44px]
                        `}
                        aria-label={`Seat ${seat.seatNumber}, ${seat.status}${isSelected ? ', currently selected' : ''}`}
                        aria-pressed={isSelected}
                        aria-disabled={isDisabled}
                        role="gridcell"
                        tabIndex={isDisabled ? -1 : 0}
                      >
                        {seat.seatNumber}
                      </button>

                      {/* Aisle space */}
                      {isAisle && <div className="w-4 sm:w-6" aria-hidden="true" />}
                    </div>
                  );
                })}
              </div>

              {/* Row number (right) */}
              <div className="w-6 sm:w-8 text-center text-xs sm:text-sm font-semibold text-gray-400" aria-hidden="true">
                {rowNumber}
              </div>
            </div>
          );
        })}
      </div>

      {/* Loading indicator */}
      {isLocking && (
        <div className="mt-4 text-center" role="status" aria-live="polite">
          <div className="inline-flex items-center gap-2 text-sm text-gray-400">
            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
            <span>Locking seat...</span>
          </div>
        </div>
      )}
    </div>
  );
}
