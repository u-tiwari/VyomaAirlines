/**
 * Flight API Service
 * Handles flight search, details, and seat availability operations
 */

import apiClient from './client';

// Types
export interface FlightSearchParams {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  passengers: number;
  class: 'economy' | 'business' | 'first';
}

export interface Flight {
  id: string;
  airlineName: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  price: number;
  availableSeats: number;
}

export interface FlightDetails extends Flight {
  aircraftType: string;
  status: string;
}

export interface Seat {
  id: string;
  seatNumber: string;
  class: 'economy' | 'business' | 'first';
  status: 'available' | 'booked' | 'locked';
  lockedUntil?: string;
}

export interface SeatLayout {
  rows: number;
  columns: string[];
  aisles: number[];
}

export interface FlightSeatsResponse {
  seats: Seat[];
  layout: SeatLayout;
}

/**
 * Search for flights based on criteria
 */
export async function searchFlights(params: FlightSearchParams): Promise<{ flights: Flight[] }> {
  const response = await apiClient.get('/flights/search', { params });
  // Backend returns { success: true, flights: [...] }
  return { flights: response.data.flights || [] };
}

/**
 * Get detailed information about a specific flight
 */
export async function getFlightDetails(flightId: string): Promise<FlightDetails> {
  const response = await apiClient.get(`/flights/${flightId}`);
  return response.data;
}

/**
 * Get seat availability and layout for a flight
 */
export async function getFlightSeats(flightId: string): Promise<FlightSeatsResponse> {
  const response = await apiClient.get(`/flights/${flightId}/seats`);
  return response.data;
}

/**
 * Get airport suggestions for autocomplete
 */
export async function getAirportSuggestions(query: string): Promise<string[]> {
  if (!query || query.length < 1) {
    return [];
  }
  
  try {
    const response = await apiClient.get('/flights/airports/search', { 
      params: { q: query } 
    });
    return response.data.airports || [];
  } catch (error) {
    console.error('Error fetching airport suggestions:', error);
    return [];
  }
}
