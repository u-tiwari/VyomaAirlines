'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { searchFlights, Flight, FlightSearchParams } from '@/lib/api/flights';
import Link from 'next/link';
import { useBooking } from '@/lib/hooks/useBooking';

// Airport IATA codes for common Indian/international cities
const AIRPORTS: Record<string, string> = {
  'Delhi': 'DEL', 'Mumbai': 'BOM', 'Bangalore': 'BLR', 'Chennai': 'MAA',
  'Kolkata': 'CCU', 'Hyderabad': 'HYD', 'Kochi': 'COK', 'Ahmedabad': 'AMD',
  'Pune': 'PNQ', 'Goa': 'GOI', 'Jaipur': 'JAI', 'Lucknow': 'LKO',
  'Dubai': 'DXB', 'Singapore': 'SIN', 'London': 'LHR', 'Frankfurt': 'FRA',
  'New York': 'JFK', 'Bangkok': 'BKK', 'Kuala Lumpur': 'KUL', 'Doha': 'DOH',
};

function formatTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}
function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
function formatDuration(dep: string, arr: string) {
  const diffMs = new Date(arr).getTime() - new Date(dep).getTime();
  const hours = Math.floor(diffMs / 3600000);
  const mins = Math.floor((diffMs % 3600000) / 60000);
  return `${hours}h ${mins}m`;
}
function formatPrice(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}

function FlightSearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setFlight } = useBooking();

  const [from, setFrom] = useState(searchParams.get('origin') || '');
  const [to, setTo] = useState(searchParams.get('destination') || '');
  const [departure, setDeparture] = useState(searchParams.get('departureDate') || searchParams.get('date') || '');
  const [returnDate, setReturnDate] = useState(searchParams.get('returnDate') || '');
  const [passengers, setPassengers] = useState(Number(searchParams.get('passengers')) || 1);
  const [cabinClass, setCabinClass] = useState<'economy' | 'business' | 'first'>(
    (searchParams.get('class') as any) || 'economy'
  );
  const [flights, setFlights] = useState<Flight[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');
  const [sortBy, setSortBy] = useState<'price' | 'duration' | 'departure'>('price');
  const today = new Date().toISOString().split('T')[0];

  // Auto-search if query params present
  useEffect(() => {
    if (from && to && departure) handleSearch();
  }, []);

  const handleSearch = async () => {
    if (!from || !to || !departure) {
      setError('Please fill in origin, destination, and departure date.');
      return;
    }
    setError('');
    setSearching(true);
    setSearched(false);
    try {
      const params: FlightSearchParams = {
        origin: from, destination: to, departureDate: departure,
        passengers, class: cabinClass,
        ...(returnDate ? { returnDate } : {}),
      };
      const result = await searchFlights(params);
      setFlights(result.flights);
      setSearched(true);
    } catch (e: any) {
      setError(e.response?.data?.error || 'Search failed. Please try again.');
      setFlights([]);
      setSearched(true);
    } finally {
      setSearching(false);
    }
  };

  const handleBook = (flight: Flight) => {
    setFlight(flight);
    router.push(`/booking/seats?flightId=${flight.id}`);
  };

  const sorted = [...flights].sort((a, b) => {
    if (sortBy === 'price') return a.price - b.price;
    if (sortBy === 'duration') {
      const dA = new Date(a.arrivalTime).getTime() - new Date(a.departureTime).getTime();
      const dB = new Date(b.arrivalTime).getTime() - new Date(b.departureTime).getTime();
      return dA - dB;
    }
    return new Date(a.departureTime).getTime() - new Date(b.departureTime).getTime();
  });

  const cheapest = flights.length > 0 ? Math.min(...flights.map(f => f.price)) : Infinity;

  return (
    <div style={{ minHeight: '100vh', paddingTop: '80px', paddingBottom: '60px', position: 'relative' }}>
      <div className="dot-grid" aria-hidden="true" />
      <div className="orb orb-1" style={{ top: '10%', left: '-10%' }} aria-hidden="true" />
      <div className="orb orb-2" style={{ top: '40%', right: '-10%' }} aria-hidden="true" />

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 24px', position: 'relative', zIndex: 1 }}>
        {/* Page heading */}
        <div style={{ marginBottom: '32px' }}>
          <Link href="/" style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '13px', color: 'var(--txt-2)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '16px' }}>
            ← Back to Home
          </Link>
          <h1 style={{ fontFamily: 'var(--font-syne)', fontSize: '32px', fontWeight: 800, color: 'var(--txt-1)', letterSpacing: '-0.02em', marginBottom: '6px' }}>
            Search Flights
          </h1>
          <p style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '15px', color: 'var(--txt-2)' }}>
            Find the best fares across 500+ destinations
          </p>
        </div>

        {/* Search form */}
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '20px',
          padding: '28px', marginBottom: '32px', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
          boxShadow: 'var(--card-shadow)',
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '16px' }}>
            {([
              { label: 'FROM', value: from, setter: setFrom, placeholder: 'Delhi, DEL...', type: 'text', list: 'airports-from' },
              { label: 'TO', value: to, setter: setTo, placeholder: 'Mumbai, BOM...', type: 'text', list: 'airports-to' },
              { label: 'DEPARTURE', value: departure, setter: setDeparture, placeholder: '', type: 'date', min: today },
              { label: 'RETURN', value: returnDate, setter: setReturnDate, placeholder: 'Optional', type: 'date', min: departure || today },
            ] as any[]).map(({ label, value, setter, placeholder, type, min, list }) => (
              <div key={label}>
                <label style={{ display: 'block', fontFamily: 'var(--font-dm-sans)', fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--txt-2)', marginBottom: '6px' }}>
                  {label}
                </label>
                <input
                  list={list}
                  type={type}
                  min={min}
                  value={value}
                  placeholder={placeholder}
                  onChange={(e) => setter(e.target.value)}
                  style={{
                    width: '100%', padding: '12px 14px',
                    background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: '11px',
                    fontFamily: 'var(--font-dm-sans)', fontSize: '14px', color: 'var(--txt-1)',
                    outline: 'none', transition: 'border-color 0.2s',
                  }}
                />
                {list && (
                  <datalist id={list}>
                    {Object.keys(AIRPORTS).map(city => (
                      <option key={city} value={city}>{city} ({AIRPORTS[city]})</option>
                    ))}
                  </datalist>
                )}
              </div>
            ))}

            <div>
              <label style={{ display: 'block', fontFamily: 'var(--font-dm-sans)', fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--txt-2)', marginBottom: '6px' }}>
                PASSENGERS
              </label>
              <input type="number" min={1} max={9} value={passengers} onChange={e => setPassengers(Number(e.target.value))}
                style={{ width: '100%', padding: '12px 14px', background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: '11px', fontFamily: 'var(--font-dm-sans)', fontSize: '14px', color: 'var(--txt-1)', outline: 'none' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontFamily: 'var(--font-dm-sans)', fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--txt-2)', marginBottom: '6px' }}>
                CABIN CLASS
              </label>
              <select value={cabinClass} onChange={e => setCabinClass(e.target.value as any)}
                style={{ width: '100%', padding: '12px 14px', background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: '11px', fontFamily: 'var(--font-dm-sans)', fontSize: '14px', color: 'var(--txt-1)', outline: 'none', cursor: 'pointer' }}>
                <option value="economy">Economy</option>
                <option value="business">Business</option>
                <option value="first">First Class</option>
              </select>
            </div>
          </div>

          {error && <p style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '13px', color: '#ef4444', marginBottom: '12px' }}>{error}</p>}

          <button onClick={handleSearch} disabled={searching} style={{
            width: '100%', height: '52px', borderRadius: '12px', border: 'none',
            background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
            fontFamily: 'var(--font-dm-sans)', fontSize: '15px', fontWeight: 600, color: '#fff',
            cursor: searching ? 'not-allowed' : 'pointer', opacity: searching ? 0.7 : 1,
            boxShadow: '0 0 24px var(--accent-glow)', transition: 'all 0.25s',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
          }}>
            {searching ? (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.6s linear infinite' }}><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
                Searching...
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                Search Flights
              </>
            )}
          </button>
        </div>

        {/* Loading */}
        {searching && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '64px 0', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '50%', border: '3px solid var(--border)', borderTopColor: 'var(--accent)', animation: 'spin 0.8s linear infinite' }} />
            <p style={{ fontFamily: 'var(--font-dm-sans)', color: 'var(--txt-2)' }}>Searching for the best fares...</p>
          </div>
        )}

        {/* Results */}
        {!searching && searched && (
          <>
            {flights.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                <p style={{ fontFamily: 'var(--font-dm-sans)', color: 'var(--txt-2)', fontSize: '14px' }}>
                  <span style={{ color: 'var(--txt-1)', fontWeight: 700 }}>{flights.length}</span> flights found
                  {from && to ? ` · ${from} → ${to}` : ''}
                </p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {(['price', 'duration', 'departure'] as const).map(s => (
                    <button key={s} onClick={() => setSortBy(s)} style={{
                      fontFamily: 'var(--font-dm-sans)', fontSize: '12px', fontWeight: 600,
                      padding: '6px 14px', borderRadius: '100px', border: '1px solid var(--border)',
                      background: sortBy === s ? 'var(--accent)' : 'var(--surface)',
                      color: sortBy === s ? '#fff' : 'var(--txt-2)',
                      cursor: 'pointer', textTransform: 'capitalize', transition: 'all 0.2s',
                    }}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {flights.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '80px 24px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '20px' }}>
                <div style={{ width: 56, height: 56, borderRadius: 16, background: 'var(--accent-soft)', border: '1px solid var(--border-active)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17.8 19.2L16 11l3.5-3.5C21 6 21 4 19.5 2.5S18 1 16.5 2.5L13 6 4.8 4.2A1 1 0 0 0 4 5l3 3-4 1 3 3 1-4 3 3A1 1 0 0 0 11.8 11.2L19.2 7.8"/></svg>
                </div>
                <h2 style={{ fontFamily: 'var(--font-syne)', fontSize: '20px', fontWeight: 700, color: 'var(--txt-1)', marginBottom: '8px' }}>No flights found</h2>
                <p style={{ fontFamily: 'var(--font-dm-sans)', color: 'var(--txt-2)', fontSize: 14 }}>Try different dates or airports. Flights are available 14 days from today.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {sorted.map((f, i) => (
                  <FlightCard key={f.id} flight={f} isCheapest={f.price === cheapest} onBook={() => handleBook(f)} index={i} />
                ))}
              </div>
            )}
          </>
        )}

        {/* Initial empty state */}
        {!searching && !searched && (
          <div style={{ textAlign: 'center', padding: '80px 24px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '20px' }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: 'var(--accent-soft)', border: '1px solid var(--border-active)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.27h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
            </div>
            <h2 style={{ fontFamily: 'var(--font-syne)', fontSize: '20px', fontWeight: 700, color: 'var(--txt-1)', marginBottom: '8px' }}>Where to, traveller?</h2>
            <p style={{ fontFamily: 'var(--font-dm-sans)', color: 'var(--txt-2)', fontSize: 14 }}>Enter your travel details above and discover the best fares.</p>
          </div>
        )}
      </div>
      <style jsx global>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

interface FlightCardProps {
  flight: Flight;
  isCheapest: boolean;
  onBook: () => void;
  index: number;
}

function FlightCard({ flight, isCheapest, onBook, index }: FlightCardProps) {
  const dep = formatTime(flight.departureTime);
  const arr = formatTime(flight.arrivalTime);
  const depDate = formatDate(flight.departureTime);
  const dur = formatDuration(flight.departureTime, flight.arrivalTime);

  return (
    <div
      style={{
        background: 'var(--surface)', border: `1px solid ${isCheapest ? 'var(--border-active)' : 'var(--border)'}`,
        borderRadius: '16px', padding: '20px 24px',
        backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
        boxShadow: isCheapest ? '0 0 24px var(--accent-glow)' : 'var(--card-shadow)',
        display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap',
        animation: `fadeUp 0.4s ${index * 0.05}s both`,
        position: 'relative',
      }}
    >
      {isCheapest && (
        <div style={{
          position: 'absolute', top: '-1px', right: '24px',
          background: 'var(--accent)', color: '#fff', fontSize: '10px', fontWeight: 700,
          fontFamily: 'var(--font-dm-sans)', letterSpacing: '0.1em', textTransform: 'uppercase',
          padding: '3px 10px', borderRadius: '0 0 8px 8px',
        }}>
          Best Value
        </div>
      )}

      {/* Airline icon */}
      <div style={{ minWidth: '110px' }}>
        <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'var(--accent-soft)', border: '1px solid var(--border-active)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '6px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17.8 19.2L16 11l3.5-3.5C21 6 21 4 19.5 2.5S18 1 16.5 2.5L13 6 4.8 4.2A1 1 0 0 0 4 5l3 3-4 1 3 3 1-4 3 3A1 1 0 0 0 11.8 11.2L19.2 7.8"/></svg>
        </div>
        <p style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '13px', fontWeight: 700, color: 'var(--txt-1)' }}>{flight.airlineName}</p>
        <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '11px', color: 'var(--txt-2)' }}>{flight.flightNumber}</p>
      </div>

      {/* Route */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '16px', minWidth: '260px' }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '22px', fontWeight: 700, color: 'var(--txt-1)', lineHeight: 1 }}>{dep}</p>
          <p style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '13px', color: 'var(--txt-2)' }}>{flight.origin}</p>
          <p style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '11px', color: 'var(--txt-3)' }}>{depDate}</p>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
          <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '11px', color: 'var(--txt-2)' }}>{dur}</p>
          <div style={{ width: '100%', height: '1px', background: 'linear-gradient(to right, transparent, var(--border-active), transparent)', position: 'relative' }}>
            <span style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', lineHeight: 0, background: 'var(--surface)', padding: '0 4px' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--accent)" stroke="none"><path d="M17.8 19.2L16 11l3.5-3.5C21 6 21 4 19.5 2.5S18 1 16.5 2.5L13 6 4.8 4.2A1 1 0 0 0 4 5l3 3-4 1 3 3 1-4 3 3A1 1 0 0 0 11.8 11.2L19.2 7.8"/></svg>
            </span>
          </div>
          <p style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '11px', color: 'var(--txt-3)' }}>Direct</p>
        </div>

        <div style={{ textAlign: 'center' }}>
          <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '22px', fontWeight: 700, color: 'var(--txt-1)', lineHeight: 1 }}>{arr}</p>
          <p style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '13px', color: 'var(--txt-2)' }}>{flight.destination}</p>
          <p style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '11px', color: 'var(--txt-3)' }}>{flight.availableSeats} seats left</p>
        </div>
      </div>

      {/* Price + Book */}
      <div style={{ textAlign: 'right', minWidth: '140px' }}>
        <p style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '26px', fontWeight: 700, color: isCheapest ? 'var(--accent)' : 'var(--txt-1)', letterSpacing: '-0.02em', lineHeight: 1 }}>
          {formatPrice(flight.price)}
        </p>
        <p style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '11px', color: 'var(--txt-2)', marginBottom: '10px' }}>per person</p>
        <button onClick={onBook} style={{
          padding: '10px 24px', borderRadius: '10px', border: 'none',
          background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
          fontFamily: 'var(--font-dm-sans)', fontSize: '14px', fontWeight: 600, color: '#fff',
          cursor: 'pointer', transition: 'all 0.25s', boxShadow: '0 0 16px var(--accent-glow)',
          whiteSpace: 'nowrap',
        }}
          onMouseEnter={e => { (e.target as any).style.transform = 'translateY(-2px)'; }}
          onMouseLeave={e => { (e.target as any).style.transform = ''; }}
        >
          Book Now
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', marginLeft: 2 }}><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </button>
      </div>
    </div>
  );
}

export default function FlightSearchPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: 'var(--txt-2)', fontFamily: 'var(--font-dm-sans)' }}>Loading...</p>
    </div>}>
      <FlightSearchContent />
    </Suspense>
  );
}
