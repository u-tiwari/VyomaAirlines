'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import { getUserBookings, Booking } from '@/lib/api/bookings';
import Link from 'next/link';

function formatTime(s: string) {
  return new Date(s).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}
function formatDate(s: string) {
  return new Date(s).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatPrice(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}

export default function BookingsPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) router.push('/auth/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      try {
        setIsLoading(true);
        const data = await getUserBookings();
        const now = new Date();
        const sorted = data.sort((a, b) => {
          const dA = new Date(a.flight.departureTime);
          const dB = new Date(b.flight.departureTime);
          const uA = dA >= now, uB = dB >= now;
          if (uA && !uB) return -1;
          if (!uA && uB) return 1;
          return uA ? dA.getTime() - dB.getTime() : dB.getTime() - dA.getTime();
        });
        setBookings(sorted);
      } catch (e: any) {
        setError(e.response?.data?.error || 'Failed to load bookings');
      } finally {
        setIsLoading(false);
      }
    };
    fetch();
  }, [user]);

  const S = { fontFamily: 'var(--font-dm-sans)' };
  const pageStyle = { minHeight: '100vh', paddingTop: '80px', paddingBottom: '60px', position: 'relative' as const };
  const containerStyle = { maxWidth: '900px', margin: '0 auto', padding: '0 24px', position: 'relative' as const, zIndex: 1 };
  const cardStyle = {
    background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '16px',
    padding: '22px', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
    boxShadow: 'var(--card-shadow)',
  };

  if (authLoading || isLoading) return (
    <div style={{ ...pageStyle, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: '44px', height: '44px', borderRadius: '50%', border: '3px solid var(--border)', borderTopColor: 'var(--accent)', animation: 'spin 0.8s linear infinite', margin: '0 auto 14px' }} />
        <p style={{ ...S, color: 'var(--txt-2)' }}>Loading your bookings...</p>
      </div>
      <style jsx global>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (!user) return null;

  const upcoming = bookings.filter(b => new Date(b.flight.departureTime) >= new Date());
  const past = bookings.filter(b => new Date(b.flight.departureTime) < new Date());

  return (
    <div style={pageStyle}>
      <div className="dot-grid" aria-hidden="true" />
      <div className="orb orb-1" aria-hidden="true" />

      <div style={containerStyle}>
        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontFamily: 'var(--font-syne)', fontSize: '32px', fontWeight: 800, color: 'var(--txt-1)', letterSpacing: '-0.02em', marginBottom: '8px' }}>
            My Bookings
          </h1>
          <p style={{ ...S, fontSize: '15px', color: 'var(--txt-2)' }}>
            {user.fullName} · {bookings.length} booking{bookings.length !== 1 ? 's' : ''} total
          </p>
        </div>

        {/* Error */}
        {error && (
          <div style={{ ...cardStyle, border: '1px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.05)', marginBottom: '20px', ...S, fontSize: '14px', color: '#ef4444' }}>
            ⚠️ {error}
          </div>
        )}

        {/* Empty */}
        {!error && bookings.length === 0 && (
          <div style={{ ...cardStyle, textAlign: 'center', padding: '72px 24px' }}>
            <div style={{ fontSize: '52px', marginBottom: '16px' }}>🎫</div>
            <h2 style={{ fontFamily: 'var(--font-syne)', fontSize: '22px', fontWeight: 700, color: 'var(--txt-1)', marginBottom: '8px' }}>
              No bookings yet
            </h2>
            <p style={{ ...S, color: 'var(--txt-2)', marginBottom: '24px' }}>
              You haven't made any flight bookings. Start exploring!
            </p>
            <Link href="/flights/search" style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              padding: '12px 28px', borderRadius: '12px',
              background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
              color: '#fff', ...S, fontSize: '15px', fontWeight: 600, textDecoration: 'none',
              boxShadow: '0 0 20px var(--accent-glow)',
            }}>
              🔍 Search Flights
            </Link>
          </div>
        )}

        {/* Upcoming */}
        {upcoming.length > 0 && (
          <div style={{ marginBottom: '32px' }}>
            <h2 style={{ fontFamily: 'var(--font-syne)', fontSize: '18px', fontWeight: 700, color: 'var(--txt-1)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: 'var(--accent)' }}>✈</span> Upcoming Flights
              <span style={{
                ...S, fontSize: '12px', fontWeight: 600,
                background: 'var(--accent-soft)', color: 'var(--accent)', padding: '3px 10px', borderRadius: '100px'
              }}>
                {upcoming.length}
              </span>
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {upcoming.map((b, i) => <BookingCard key={b.id} booking={b} isUpcoming router={router} index={i} />)}
            </div>
          </div>
        )}

        {/* Past */}
        {past.length > 0 && (
          <div>
            <h2 style={{ fontFamily: 'var(--font-syne)', fontSize: '18px', fontWeight: 700, color: 'var(--txt-1)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: 'var(--txt-3)' }}>🕐</span> Past Flights
              <span style={{ ...S, fontSize: '12px', fontWeight: 600, background: 'var(--input-bg)', color: 'var(--txt-3)', padding: '3px 10px', borderRadius: '100px' }}>
                {past.length}
              </span>
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {past.map((b, i) => <BookingCard key={b.id} booking={b} isUpcoming={false} router={router} index={i} />)}
            </div>
          </div>
        )}
      </div>
      <style jsx global>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function BookingCard({ booking, isUpcoming, router, index }: { booking: Booking; isUpcoming: boolean; router: any; index: number }) {
  const S = { fontFamily: 'var(--font-dm-sans)' };
  const dep = { time: formatTime(booking.flight.departureTime), date: formatDate(booking.flight.departureTime) };
  const arr = { time: formatTime(booking.flight.arrivalTime), date: formatDate(booking.flight.arrivalTime) };

  return (
    <div style={{
      background: 'var(--surface)', border: `1px solid ${isUpcoming ? 'var(--border-active)' : 'var(--border)'}`,
      borderRadius: '16px', padding: '20px 22px',
      backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
      boxShadow: isUpcoming ? '0 0 20px var(--accent-glow)' : 'var(--card-shadow)',
      opacity: isUpcoming ? 1 : 0.75,
      display: 'flex', alignItems: 'center', flexWrap: 'wrap' as const, gap: '20px',
      animation: `fadeUp 0.3s ${index * 0.06}s both`,
    }}>
      {/* Left: airline + route */}
      <div style={{ flex: 1, minWidth: '220px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'var(--accent-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px' }}>✈</div>
          <div>
            <p style={{ ...S, fontSize: '14px', fontWeight: 700, color: 'var(--txt-1)' }}>{booking.flight.airlineName}</p>
            <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '11px', color: 'var(--txt-2)' }}>{booking.flight.flightNumber}</p>
          </div>
          <span style={{
            marginLeft: 'auto', ...S, fontSize: '11px', fontWeight: 600,
            padding: '3px 10px', borderRadius: '100px',
            background: isUpcoming ? 'rgba(34,197,94,0.12)' : 'var(--input-bg)',
            color: isUpcoming ? '#22c55e' : 'var(--txt-3)',
          }}>
            {isUpcoming ? 'Upcoming' : 'Completed'}
          </span>
        </div>

        {/* Times */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div>
            <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '20px', fontWeight: 700, color: 'var(--txt-1)', lineHeight: 1 }}>{dep.time}</p>
            <p style={{ ...S, fontSize: '12px', color: 'var(--txt-2)' }}>{booking.flight.origin}</p>
            <p style={{ ...S, fontSize: '11px', color: 'var(--txt-3)' }}>{dep.date}</p>
          </div>
          <div style={{ flex: 1, height: '1px', background: 'var(--border)', position: 'relative' }}>
            <span style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', fontSize: '12px', color: 'var(--accent)' }}>✈</span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '20px', fontWeight: 700, color: 'var(--txt-1)', lineHeight: 1 }}>{arr.time}</p>
            <p style={{ ...S, fontSize: '12px', color: 'var(--txt-2)' }}>{booking.flight.destination}</p>
            <p style={{ ...S, fontSize: '11px', color: 'var(--txt-3)' }}>{arr.date}</p>
          </div>
        </div>

        {/* Tags */}
        <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' as const }}>
          {[
            `👤 ${booking.passenger?.name || 'Unknown'}`,
            `💺 ${booking.seat?.seatNumber || 'Unknown'}`,
            `🏷️ ${booking.seat?.seatClass || 'Unknown'}`,
          ].map(tag => (
            <span key={tag} style={{ ...S, fontSize: '11px', color: 'var(--txt-2)', background: 'var(--input-bg)', border: '1px solid var(--border)', padding: '3px 9px', borderRadius: '100px' }}>{tag}</span>
          ))}
        </div>
      </div>

      {/* Right: price + ticket button */}
      <div style={{ textAlign: 'right', minWidth: '140px' }}>
        <p style={{ ...S, fontSize: '11px', color: 'var(--txt-2)', marginBottom: '4px' }}>Total Paid</p>
        <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '22px', fontWeight: 700, color: '#22c55e', marginBottom: '12px' }}>
          {formatPrice(booking.payment.amount)}
        </p>
        <button onClick={() => router.push(`/tickets/${booking.id}`)} style={{
          padding: '9px 18px', borderRadius: '10px', border: 'none',
          background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
          ...S, fontSize: '13px', fontWeight: 600, color: '#fff',
          cursor: 'pointer', boxShadow: '0 0 14px var(--accent-glow)', transition: 'all 0.2s',
          width: '100%',
        }}>
          🎫 View Ticket
        </button>
        <p style={{ ...S, fontSize: '10px', color: 'var(--txt-3)', marginTop: '8px', fontFamily: 'var(--font-dm-mono)' }}>
          #{booking.id.slice(0, 8)}
        </p>
      </div>
    </div>
  );
}
