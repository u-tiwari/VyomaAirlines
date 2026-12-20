import { useRouter } from 'next/navigation';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';

interface BookingConfirmationProps {
  bookingId: string;
  ticketId: string;
  passengerName: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departureTime: string;
  seatNumber: string;
  amount: number;
}

/**
 * Booking Confirmation Component
 * 
 * Displays success message after successful booking:
 * - Success icon and message
 * - Booking ID and ticket ID
 * - Key booking details (passenger, flight, seat)
 * - View Ticket button
 * 
 * Requirements: 11.1, 11.2, 11.3, 16.2
 */
export default function BookingConfirmation({
  bookingId,
  ticketId,
  passengerName,
  flightNumber,
  origin,
  destination,
  departureTime,
  seatNumber,
  amount,
}: BookingConfirmationProps) {
  const router = useRouter();

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center px-4 py-12">
      <Card className="max-w-2xl w-full p-8 md:p-12">
        {/* Success Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center">
            <svg className="w-12 h-12 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>

        {/* Success Message */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">
            Booking Confirmed!
          </h1>
          <p className="text-lg text-gray-400">
            Your flight has been successfully booked. A confirmation email has been sent to your registered email address.
          </p>
        </div>

        {/* Booking IDs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 p-6 bg-gray-800/30 rounded-lg">
          <div>
            <p className="text-sm text-gray-400 mb-1">Booking ID</p>
            <p className="text-lg font-mono font-semibold text-white">{bookingId}</p>
          </div>
          <div>
            <p className="text-sm text-gray-400 mb-1">Ticket ID</p>
            <p className="text-lg font-mono font-semibold text-white">{ticketId}</p>
          </div>
        </div>

        {/* Booking Details */}
        <div className="space-y-6 mb-8">
          <div className="border-t border-gray-700 pt-6">
            <h2 className="text-xl font-semibold text-white mb-4">Booking Details</h2>
            
            <div className="space-y-4">
              {/* Passenger */}
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-blue-400 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <div>
                  <p className="text-sm text-gray-400">Passenger</p>
                  <p className="text-lg font-medium text-white">{passengerName}</p>
                </div>
              </div>

              {/* Flight */}
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-blue-400 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
                <div>
                  <p className="text-sm text-gray-400">Flight</p>
                  <p className="text-lg font-medium text-white">{flightNumber}</p>
                </div>
              </div>

              {/* Route */}
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-blue-400 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <div>
                  <p className="text-sm text-gray-400">Route</p>
                  <p className="text-lg font-medium text-white">{origin} → {destination}</p>
                </div>
              </div>

              {/* Departure */}
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-blue-400 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <div>
                  <p className="text-sm text-gray-400">Departure</p>
                  <p className="text-lg font-medium text-white">{formatDateTime(departureTime)}</p>
                </div>
              </div>

              {/* Seat */}
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-blue-400 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <div>
                  <p className="text-sm text-gray-400">Seat</p>
                  <p className="text-lg font-medium text-white">{seatNumber}</p>
                </div>
              </div>

              {/* Amount Paid */}
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-blue-400 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-sm text-gray-400">Amount Paid</p>
                  <p className="text-lg font-medium text-green-400">₹{amount.toFixed(2)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Important Notice */}
        <div className="mb-8 p-4 bg-blue-900/20 border border-blue-800/30 rounded-lg">
          <div className="flex gap-3">
            <svg className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-sm font-medium text-blue-300 mb-1">Important Information</p>
              <p className="text-sm text-blue-200">
                Please arrive at the airport at least 2 hours before departure for domestic flights and 3 hours for international flights. 
                Carry a valid ID and your digital ticket.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          <Button
            variant="primary"
            onClick={() => router.push(`/tickets/${bookingId}`)}
            className="flex-1"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
            </svg>
            View Ticket
          </Button>
          <Button
            variant="secondary"
            onClick={() => router.push('/profile/bookings')}
            className="flex-1"
          >
            View All Bookings
          </Button>
        </div>
      </Card>
    </div>
  );
}
