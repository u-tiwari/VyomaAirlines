'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import { getFlightDetails, FlightDetails } from '@/lib/api/flights';
import { useBooking } from '@/lib/hooks/useBooking';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';

/**
 * Flight Details Page
 * 
 * Displays detailed information about a specific flight:
 * - Complete flight information (airline, route, times, aircraft)
 * - Pricing breakdown by class
 * - Available seats count
 * - Continue to seat selection button
 * 
 * Requirements: 6.5, 6.6
 */
export default function FlightDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const flightId = params.id as string;
  const { user, isLoading: authLoading } = useAuth();
  const { setSelectedFlight } = useBooking();

  const [flight, setFlight] = useState<FlightDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Redirect to login if not authenticated
   */
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login');
    }
  }, [user, authLoading, router]);

  /**
   * Fetch flight details
   */
  useEffect(() => {
    if (!user || !flightId) return;

    const fetchFlightDetails = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await getFlightDetails(flightId);
        setFlight(data);
      } catch (err: any) {
        console.error('Failed to fetch flight details:', err);
        const errorMessage = err.response?.data?.error || 'Failed to load flight details';
        setError(errorMessage);
        
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('toast:error', {
            detail: { message: errorMessage }
          }));
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchFlightDetails();
  }, [user, flightId]);

  /**
   * Handle continue to seat selection
   */
  const handleContinue = () => {
    if (flight) {
      setSelectedFlight(flight);
      router.push('/booking/seats');
    }
  };

  /**
   * Format date and time
   */
  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
      date: date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    };
  };

  /**
   * Calculate duration in hours and minutes
   */
  const parseDuration = (duration: string) => {
    // Duration format: "2h 30m" or "2:30"
    const match = duration.match(/(\d+)h?\s*(\d+)?m?/);
    if (match) {
      const hours = parseInt(match[1]);
      const minutes = match[2] ? parseInt(match[2]) : 0;
      return { hours, minutes };
    }
    return { hours: 0, minutes: 0 };
  };

  // Show loading state
  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-navy-black dark:bg-navy-black light:bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // Show error state
  if (error || !flight) {
    return (
      <div className="min-h-screen bg-navy-black dark:bg-navy-black light:bg-slate-50 flex items-center justify-center px-4">
        <Card className="max-w-md w-full p-8 text-center">
          <div className="text-red-400 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Flight Not Found</h2>
          <p className="text-gray-400 mb-6">{error || 'The flight you are looking for does not exist.'}</p>
          <Button variant="primary" onClick={() => router.push('/flights/search')}>
            Back to Search
          </Button>
        </Card>
      </div>
    );
  }

  const departure = formatDateTime(flight.departureTime);
  const arrival = formatDateTime(flight.arrivalTime);
  const duration = parseDuration(flight.duration);

  // Calculate pricing by class
  const basePrice = flight.price;
  const economyPrice = basePrice;
  const businessPrice = basePrice * 2.5;
  const firstClassPrice = basePrice * 4.0;

  return (
    <div className="min-h-screen bg-navy-black dark:bg-navy-black light:bg-slate-50 py-12 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-smooth mb-4"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Search
          </button>
          <h1 className="text-3xl md:text-4xl font-bold text-white">Flight Details</h1>
        </div>

        {/* Flight Information Card */}
        <Card className="p-6 md:p-8 mb-6">
          {/* Airline Header */}
          <div className="flex items-center gap-4 mb-8 pb-6 border-b border-gray-700">
            <div className="w-16 h-16 bg-royal-blue rounded-xl flex items-center justify-center">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">{flight.airlineName}</h2>
              <p className="text-gray-400">{flight.flightNumber}</p>
            </div>
            <div className="ml-auto">
              <span className={`px-4 py-2 rounded-full text-sm font-medium ${
                flight.status === 'scheduled' ? 'bg-green-900/30 text-green-400' :
                flight.status === 'delayed' ? 'bg-yellow-900/30 text-yellow-400' :
                'bg-gray-700 text-gray-300'
              }`}>
                {flight.status.charAt(0).toUpperCase() + flight.status.slice(1)}
              </span>
            </div>
          </div>

          {/* Route and Times */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            {/* Departure */}
            <div>
              <p className="text-sm text-gray-400 mb-2">Departure</p>
              <p className="text-3xl font-bold text-white mb-1">{departure.time}</p>
              <p className="text-lg text-gray-300 mb-1">{flight.origin}</p>
              <p className="text-sm text-gray-400">{departure.date}</p>
            </div>

            {/* Duration */}
            <div className="flex flex-col items-center justify-center">
              <p className="text-sm text-gray-400 mb-3">Duration</p>
              <div className="w-full relative">
                <div className="h-1 bg-gray-700 rounded-full"></div>
                <div className="absolute top-1/2 left-0 transform -translate-y-1/2 w-3 h-3 bg-blue-500 rounded-full"></div>
                <div className="absolute top-1/2 right-0 transform -translate-y-1/2 w-3 h-3 bg-blue-500 rounded-full"></div>
              </div>
              <p className="text-lg font-semibold text-white mt-3">
                {duration.hours}h {duration.minutes > 0 ? `${duration.minutes}m` : ''}
              </p>
              <p className="text-sm text-gray-400">Direct Flight</p>
            </div>

            {/* Arrival */}
            <div className="text-right">
              <p className="text-sm text-gray-400 mb-2">Arrival</p>
              <p className="text-3xl font-bold text-white mb-1">{arrival.time}</p>
              <p className="text-lg text-gray-300 mb-1">{flight.destination}</p>
              <p className="text-sm text-gray-400">{arrival.date}</p>
            </div>
          </div>

          {/* Aircraft and Seats */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-gray-800/30 rounded-lg">
            <div className="flex items-center gap-3">
              <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <div>
                <p className="text-sm text-gray-400">Aircraft Type</p>
                <p className="text-lg font-semibold text-white">{flight.aircraftType}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <div>
                <p className="text-sm text-gray-400">Available Seats</p>
                <p className="text-lg font-semibold text-white">{flight.availableSeats} seats</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Pricing Breakdown */}
        <Card className="p-6 md:p-8 mb-6">
          <h2 className="text-2xl font-bold text-white mb-6">Pricing by Class</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Economy */}
            <div className="p-6 bg-gray-800/30 rounded-lg border border-gray-700 hover:border-blue-500 transition-smooth">
              <h3 className="text-lg font-semibold text-white mb-2">Economy</h3>
              <p className="text-sm text-gray-400 mb-4">Standard seating with complimentary snacks</p>
              <p className="text-3xl font-bold text-blue-400">${economyPrice.toFixed(2)}</p>
              <p className="text-sm text-gray-400">per person</p>
            </div>

            {/* Business */}
            <div className="p-6 bg-gray-800/30 rounded-lg border border-gray-700 hover:border-blue-500 transition-smooth">
              <h3 className="text-lg font-semibold text-white mb-2">Business</h3>
              <p className="text-sm text-gray-400 mb-4">Extra legroom, priority boarding, meals</p>
              <p className="text-3xl font-bold text-blue-400">${businessPrice.toFixed(2)}</p>
              <p className="text-sm text-gray-400">per person</p>
            </div>

            {/* First Class */}
            <div className="p-6 bg-gray-800/30 rounded-lg border border-gray-700 hover:border-blue-500 transition-smooth">
              <h3 className="text-lg font-semibold text-white mb-2">First Class</h3>
              <p className="text-sm text-gray-400 mb-4">Luxury seating, premium service, lounge access</p>
              <p className="text-3xl font-bold text-blue-400">${firstClassPrice.toFixed(2)}</p>
              <p className="text-sm text-gray-400">per person</p>
            </div>
          </div>
        </Card>

        {/* Continue Button */}
        <div className="flex justify-end">
          <Button
            variant="primary"
            onClick={handleContinue}
            className="px-8 py-3 text-lg"
          >
            Continue to Seat Selection
            <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Button>
        </div>
      </div>
    </div>
  );
}
