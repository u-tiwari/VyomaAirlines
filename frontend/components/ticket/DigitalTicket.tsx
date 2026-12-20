import { Booking } from '@/lib/api/bookings';
import Card from '@/components/ui/Card';

interface DigitalTicketProps {
  booking: Booking;
  qrCode?: string;
}

/**
 * Digital Ticket Component
 * 
 * Displays a professional digital ticket with:
 * - Airline branding and styling
 * - Passenger information
 * - Flight details (route, times, seat)
 * - QR code for verification
 * - Booking and ticket IDs
 * - Responsive design for mobile and desktop
 * 
 * Requirements: 12.1, 12.2, 12.6, 14.1-14.4
 */
export default function DigitalTicket({ booking, qrCode }: DigitalTicketProps) {
  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
      date: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }),
      fullDate: date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    };
  };

  const departure = formatDateTime(booking.flight.departureTime);
  const arrival = formatDateTime(booking.flight.arrivalTime);
  const bookingDate = formatDateTime(booking.bookingDate);

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', fontFamily: 'var(--font-dm-sans)' }}>
      {/* Ticket Card */}
      <div style={{
        background: 'var(--surface)',
        borderRadius: '24px',
        overflow: 'hidden',
        border: '1px solid var(--border)',
        boxShadow: 'var(--card-shadow)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      }}>
        {/* Header with Airline Branding */}
        <div style={{
          background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
          padding: '28px 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: '#fff',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{
              width: '56px', height: '56px', borderRadius: '14px',
              background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}>
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </div>
            <div>
              <h1 style={{ fontFamily: 'var(--font-syne)', fontSize: '26px', fontWeight: 800, margin: 0, lineHeight: 1.2 }}>{booking.flight.airlineName}</h1>
              <p style={{ fontSize: '13px', opacity: 0.9, margin: 0 }}>Digital Boarding Pass</p>
            </div>
          </div>
          <div className="hidden md:block" style={{ textAlign: 'right' }}>
            <p style={{ fontSize: '13px', opacity: 0.9, margin: 0 }}>Flight</p>
            <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '24px', fontWeight: 700, margin: 0, lineHeight: 1.1 }}>{booking.flight.flightNumber}</p>
          </div>
        </div>

        {/* Main Ticket Content */}
        <div style={{ padding: '32px' }}>
          {/* Passenger Information */}
          <div style={{ marginBottom: '32px', paddingBottom: '24px', borderBottom: '1px solid var(--sep)' }}>
            <p style={{ fontSize: '13px', color: 'var(--txt-3)', marginBottom: '4px' }}>Passenger Name</p>
            <p style={{ fontFamily: 'var(--font-syne)', fontSize: '24px', fontWeight: 700, color: 'var(--txt-1)', marginBottom: '20px' }}>
              {booking.passenger?.name || booking.passengerName}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '16px' }}>
              <div>
                <p style={{ fontSize: '12px', color: 'var(--txt-3)', marginBottom: '4px' }}>Age</p>
                <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--txt-2)' }}>{booking.passenger?.age || booking.passengerAge} years</p>
              </div>
              <div>
                <p style={{ fontSize: '12px', color: 'var(--txt-3)', marginBottom: '4px' }}>Gender</p>
                <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--txt-2)', textTransform: 'capitalize' }}>{booking.passenger?.gender || booking.passengerGender}</p>
              </div>
              <div>
                <p style={{ fontSize: '12px', color: 'var(--txt-3)', marginBottom: '4px' }}>Passport</p>
                <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--txt-2)' }}>{booking.passenger?.passport || booking.passengerPassport}</p>
              </div>
              <div>
                <p style={{ fontSize: '12px', color: 'var(--txt-3)', marginBottom: '4px' }}>Seat</p>
                <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '18px', fontWeight: 700, color: 'var(--accent)' }}>{booking.seat?.seatNumber}</p>
              </div>
            </div>
          </div>

          {/* Flight Route */}
          <div style={{ marginBottom: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
              {/* Departure */}
              <div style={{ flex: '1', minWidth: '140px' }}>
                <p style={{ fontSize: '13px', color: 'var(--txt-3)', marginBottom: '8px' }}>Departure</p>
                <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '36px', fontWeight: 700, color: 'var(--txt-1)', lineHeight: 1, marginBottom: '4px' }}>{departure.time}</p>
                <p style={{ fontSize: '18px', fontWeight: 600, color: 'var(--txt-2)', marginBottom: '2px' }}>{booking.flight.origin}</p>
                <p style={{ fontSize: '13px', color: 'var(--txt-3)' }}>{departure.fullDate}</p>
              </div>

              {/* Flight Path */}
              <div style={{ flex: '2', display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '200px' }}>
                <div style={{ width: '100%', position: 'relative', height: '40px', display: 'flex', alignItems: 'center' }}>
                  {/* Line */}
                  <div style={{ position: 'absolute', left: 0, right: 0, height: '2px', background: 'var(--border)', top: '50%', transform: 'translateY(-50%)' }}></div>
                  {/* Dots */}
                  <div style={{ position: 'absolute', left: 0, width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent)', top: '50%', transform: 'translateY(-50%)' }}></div>
                  <div style={{ position: 'absolute', right: 0, width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent)', top: '50%', transform: 'translateY(-50%)' }}></div>
                  {/* Airplane Icon */}
                  <div style={{ position: 'absolute', left: '50%', background: 'var(--surface)', padding: '0 8px', top: '50%', transform: 'translate(-50%, -50%)', color: 'var(--accent)' }}>
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                  </div>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--txt-3)', marginTop: '4px' }}>Direct Flight</p>
              </div>

              {/* Arrival */}
              <div style={{ flex: '1', textAlign: 'right', minWidth: '140px' }}>
                <p style={{ fontSize: '13px', color: 'var(--txt-3)', marginBottom: '8px' }}>Arrival</p>
                <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '36px', fontWeight: 700, color: 'var(--txt-1)', lineHeight: 1, marginBottom: '4px' }}>{arrival.time}</p>
                <p style={{ fontSize: '18px', fontWeight: 600, color: 'var(--txt-2)', marginBottom: '2px' }}>{booking.flight.destination}</p>
                <p style={{ fontSize: '13px', color: 'var(--txt-3)' }}>{arrival.fullDate}</p>
              </div>
            </div>
          </div>

          {/* Additional Details */}
          <div style={{
            background: 'var(--input-bg)',
            borderRadius: '16px',
            padding: '24px',
            display: 'flex',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
            marginBottom: '32px'
          }}>
            <div>
              <p style={{ fontSize: '12px', color: 'var(--txt-3)', marginBottom: '4px' }}>Class</p>
              <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--txt-1)', textTransform: 'capitalize' }}>{booking.seat?.seatClass || booking.seat?.class}</p>
            </div>
            <div>
              <p style={{ fontSize: '12px', color: 'var(--txt-3)', marginBottom: '4px' }}>Booking ID</p>
              <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '14px', fontWeight: 600, color: 'var(--txt-1)' }}>{(booking.id || (booking as any).bookingId || 'UNKNOWN').slice(0, 8)}</p>
            </div>
            <div>
              <p style={{ fontSize: '12px', color: 'var(--txt-3)', marginBottom: '4px' }}>Ticket ID</p>
              <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '14px', fontWeight: 600, color: 'var(--txt-1)' }}>{(booking.ticketId || '').slice(0, 8)}</p>
            </div>
            <div>
              <p style={{ fontSize: '12px', color: 'var(--txt-3)', marginBottom: '4px' }}>Booked On</p>
              <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--txt-1)' }}>{bookingDate.date}</p>
            </div>
          </div>

          {/* QR Code Section */}
          {qrCode && (
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
              <div style={{
                background: '#fff',
                padding: '16px',
                borderRadius: '16px',
                display: 'inline-block',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
              }}>
                <img
                  src={qrCode}
                  alt="Boarding Pass QR Code"
                  style={{ width: '180px', height: '180px', display: 'block' }}
                />
              </div>
              <p style={{ fontSize: '13px', color: 'var(--txt-3)', marginTop: '12px' }}>
                Scan this code at the airport for boarding
              </p>
            </div>
          )}

          {/* Important Information */}
          <div style={{
            background: 'var(--accent-soft)',
            border: '1px solid var(--accent)',
            borderRadius: '12px',
            padding: '16px 20px',
            display: 'flex',
            gap: '12px'
          }}>
            <svg style={{ width: '20px', height: '20px', color: 'var(--accent)', flexShrink: 0, marginTop: '2px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--accent)', marginBottom: '8px', margin: 0 }}>Important Boarding Information:</p>
              <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: 'var(--accent)', opacity: 0.9 }}>
                <li style={{ marginBottom: '4px' }}>Arrive at the airport at least 2 hours before departure</li>
                <li style={{ marginBottom: '4px' }}>Carry a valid government-issued photo ID</li>
                <li style={{ marginBottom: '4px' }}>Complete web check-in 24 hours before departure</li>
                <li style={{ marginBottom: 0 }}>Baggage allowance: Check-in 23kg, Cabin 7kg</li>
              </ul>
            </div>
          </div>

          {/* Contact Information */}
          <div style={{ textAlign: 'center', marginTop: '24px' }}>
            <p style={{ fontSize: '13px', color: 'var(--txt-3)', margin: 0 }}>
              For assistance, contact: <span style={{ color: 'var(--accent)' }}>support@airline.com</span> | <span style={{ color: 'var(--accent)' }}>1-800-FLY-NOW</span>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          background: 'var(--input-bg)',
          borderTop: '1px solid var(--sep)',
          padding: '16px 32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <p style={{ fontSize: '12px', color: 'var(--txt-3)', margin: 0 }}>
            This is a valid digital boarding pass. No printout required.
          </p>
          <p style={{ fontSize: '12px', color: 'var(--txt-3)', margin: 0, fontFamily: 'var(--font-dm-mono)' }}>
            Transaction ID: {booking.payment?.transactionId || 'N/A'}
          </p>
        </div>
      </div>

      {/* Mobile Wallet Notice */}
      <div style={{
        marginTop: '24px',
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: '16px',
        padding: '16px 20px',
        display: 'flex',
        gap: '12px',
        alignItems: 'flex-start'
      }}>
        <svg style={{ width: '20px', height: '20px', color: 'var(--txt-3)', flexShrink: 0, marginTop: '2px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
        <div>
          <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--txt-1)', margin: '0 0 4px 0' }}>Save to Mobile Wallet</p>
          <p style={{ fontSize: '13px', color: 'var(--txt-2)', margin: 0 }}>
            Download this ticket as PDF and add it to your mobile wallet for easy access at the airport.
          </p>
        </div>
      </div>
    </div>
  );
}
