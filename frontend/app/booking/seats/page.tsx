'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import { useBooking } from '@/lib/hooks/useBooking';
import { getFlightSeats } from '@/lib/api/flights';
import type { Seat, FlightSeatsResponse } from '@/lib/api/flights';
import SeatMap from '@/components/seat/SeatMap';
import SeatTimer from '@/components/seat/SeatTimer';
import Link from 'next/link';

export default function SeatSelectionPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { bookingState, isLoaded: bookingLoaded, setSeat, canProceedToSeats } = useBooking();

  const [seatsData, setSeatsData] = useState<FlightSeatsResponse | null>(null);
  const [isLoadingSeats, setIsLoadingSeats] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) router.push('/auth/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (bookingLoaded && !canProceedToSeats()) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('toast:error', { detail: { message: 'Please select a flight first.' } }));
      }
      router.push('/flights/search');
    }
  }, [bookingLoaded, canProceedToSeats, router]);

  useEffect(() => {
    if (!bookingState.selectedFlight) return;
    const fetchSeats = async () => {
      setIsLoadingSeats(true);
      setError(null);
      try {
        const data = await getFlightSeats(bookingState.selectedFlight!.id);
        setSeatsData(data);
      } catch (err: any) {
        setError('Failed to load seat availability. Please try again.');
      } finally {
        setIsLoadingSeats(false);
      }
    };
    fetchSeats();
  }, [bookingState.selectedFlight]);

  const handleSeatSelect = (seat: Seat, lockId: string, expiresAt: string) => setSeat(seat, lockId, expiresAt);
  const handleSeatDeselect = () => setSeat(null, null, null);
  const handleTimerExpire = () => setSeat(null, null, null);

  const S = { fontFamily: 'var(--font-dm-sans)' };
  const pageStyle = { minHeight: '100vh', paddingTop: '80px', paddingBottom: '60px', position: 'relative' as const };
  const containerStyle = { maxWidth: '1100px', margin: '0 auto', padding: '0 24px', position: 'relative' as const, zIndex: 1 };
  const cardStyle = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' };

  if (authLoading || !bookingLoaded || isLoadingSeats) {
    return (
      <div style={{ ...pageStyle, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', border: '3px solid var(--border)', borderTopColor: 'var(--accent)', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
          <p style={{ ...S, color: 'var(--txt-2)' }}>Loading seat map...</p>
        </div>
        <style jsx global>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ ...pageStyle, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ ...S, color: '#ef4444', marginBottom: '16px' }}>{error}</p>
          <button onClick={() => router.push('/flights/search')} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', background: 'var(--accent)', color: '#fff', ...S, cursor: 'pointer' }}>
            Back to Search
          </button>
        </div>
      </div>
    );
  }

  const flight = bookingState.selectedFlight;
  const selectedSeat = bookingState.selectedSeat;

  return (
    <div style={pageStyle}>
      <div className="dot-grid" aria-hidden="true" />
      <div className="orb orb-1" aria-hidden="true" />

      <div style={containerStyle}>
        {/* Header */}
        <div style={{ marginBottom: '28px' }}>
          <button onClick={() => router.back()} style={{ ...S, fontSize: '13px', color: 'var(--txt-2)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '16px', padding: 0 }}>
            ← Back
          </button>
          <h1 style={{ fontFamily: 'var(--font-syne)', fontSize: '30px', fontWeight: 800, color: 'var(--txt-1)', letterSpacing: '-0.02em', marginBottom: '6px' }}>
            Select Your Seat
          </h1>
          {flight && (
            <p style={{ ...S, color: 'var(--txt-2)', fontSize: '15px' }}>
              {flight.airlineName} {flight.flightNumber} · {flight.origin} → {flight.destination}
            </p>
          )}
        </div>

        {/* Step indicator */}
        <BookingSteps current={2} />

        {/* Timer */}
        {selectedSeat && bookingState.seatLockExpiresAt && (
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
            <SeatTimer expiresAt={bookingState.seatLockExpiresAt} onExpire={handleTimerExpire} />
          </div>
        )}

        {/* Legend */}
        <div style={{ ...cardStyle, marginBottom: '20px' }}>
          <h2 style={{ fontFamily: 'var(--font-syne)', fontSize: '16px', fontWeight: 700, color: 'var(--txt-1)', marginBottom: '14px' }}>Seat Legend</h2>
          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
            {[
              { color: '#22c55e', label: 'Available' },
              { color: '#ef4444', label: 'Booked' },
              { color: 'var(--accent)', label: 'Selected' },
              { color: '#f59e0b', label: 'Locked' },
            ].map(({ color, label }) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: color }} />
                <span style={{ ...S, fontSize: '13px', color: 'var(--txt-2)' }}>{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Seat Map */}
        {seatsData && flight && (
          <div style={{ ...cardStyle, marginBottom: '20px' }}>
            <SeatMap
              seats={seatsData.seats}
              layout={seatsData.layout}
              flightId={flight.id}
              selectedSeatId={selectedSeat?.id || null}
              onSeatSelect={handleSeatSelect}
              onSeatDeselect={handleSeatDeselect}
            />
          </div>
        )}

        {/* Selected Seat banner */}
        {selectedSeat && (
          <div style={{ ...cardStyle, border: '1px solid var(--border-active)', background: 'var(--accent-soft)', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h3 style={{ fontFamily: 'var(--font-syne)', fontSize: '16px', fontWeight: 700, color: 'var(--txt-1)' }}>
                Seat {selectedSeat.seatNumber} — {selectedSeat.class.charAt(0).toUpperCase() + selectedSeat.class.slice(1)} Class
              </h3>
              <p style={{ ...S, fontSize: '13px', color: 'var(--txt-2)' }}>Seat reserved. Complete your booking now.</p>
            </div>
            <button onClick={handleSeatDeselect} style={{ padding: '8px 18px', borderRadius: '9px', border: '1px solid var(--border)', background: 'transparent', ...S, fontSize: '13px', color: 'var(--txt-2)', cursor: 'pointer' }}>
              Change Seat
            </button>
          </div>
        )}

        {/* CTA */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button onClick={() => router.push('/flights/search')} style={{ padding: '12px 24px', borderRadius: '11px', border: '1px solid var(--border)', background: 'var(--surface)', ...S, fontSize: '14px', color: 'var(--txt-2)', cursor: 'pointer' }}>
            ← Back to Flights
          </button>
          <button
            onClick={() => router.push('/booking/passenger')}
            disabled={!selectedSeat}
            style={{
              padding: '12px 28px', borderRadius: '11px', border: 'none',
              background: selectedSeat ? 'linear-gradient(135deg, var(--accent), var(--accent-2))' : 'var(--surface)',
              ...S, fontSize: '15px', fontWeight: 600, color: selectedSeat ? '#fff' : 'var(--txt-3)',
              cursor: selectedSeat ? 'pointer' : 'not-allowed', boxShadow: selectedSeat ? '0 0 20px var(--accent-glow)' : 'none',
              transition: 'all 0.25s',
            }}
          >
            Continue to Passenger Info →
          </button>
        </div>
      </div>
      <style jsx global>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// Reusable step indicator
export function BookingSteps({ current }: { current: number }) {
  const steps = [
    { n: 1, label: 'Choose Flight' },
    { n: 2, label: 'Select Seat' },
    { n: 3, label: 'Passenger Info' },
    { n: 4, label: 'Payment' },
  ];
  return (
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '28px', gap: '0' }}>
      {steps.map((step, i) => (
        <div key={step.n} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
            <div style={{
              width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: step.n <= current ? 'var(--accent)' : 'var(--input-bg)',
              border: step.n === current ? '2px solid var(--accent)' : '1px solid var(--border)',
              fontFamily: 'var(--font-dm-sans)', fontSize: '13px', fontWeight: 700,
              color: step.n <= current ? '#fff' : 'var(--txt-3)',
              boxShadow: step.n === current ? '0 0 12px var(--accent-glow)' : 'none',
              transition: 'all 0.25s',
            }}>
              {step.n < current ? '✓' : step.n}
            </div>
            <span style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '10px', color: step.n <= current ? 'var(--txt-1)' : 'var(--txt-3)', whiteSpace: 'nowrap', textAlign: 'center' }}>
              {step.label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div style={{ flex: 1, height: '1px', background: step.n < current ? 'var(--accent)' : 'var(--border)', margin: '0 6px', marginBottom: '22px', transition: 'background 0.25s' }} />
          )}
        </div>
      ))}
    </div>
  );
}
