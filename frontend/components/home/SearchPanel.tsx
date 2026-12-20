'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type TripType = 'one-way' | 'round-trip' | 'multi-city';

// SVG icons for inputs
const PinIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
  </svg>
);
const DestIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="3 11 22 2 13 21 11 13 3 11"/>
  </svg>
);
const CalIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
  </svg>
);
const UserIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);

export default function SearchPanel() {
    const router = useRouter();
    const [tripType, setTripType] = useState<TripType>('round-trip');
    const [swapped, setSwapped] = useState(false);
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [departure, setDeparture] = useState('');
    const [returnDate, setReturnDate] = useState('');
    const [passengers, setPassengers] = useState(1);

    const handleSearch = () => {
        if (!from || !to || !departure) {
            // Navigate to /flights/search with search open
            router.push('/flights/search');
            return;
        }
        const params = new URLSearchParams({
            origin: from,
            destination: to,
            departureDate: departure,
            passengers: String(passengers),
            class: 'economy',
            ...(returnDate ? { returnDate } : {}),
        });
        router.push(`/flights/search?${params.toString()}`);
    };

    const handleSwap = () => {
        setSwapped((s) => !s);
        const tmp = from;
        setFrom(to);
        setTo(tmp);
    };

    const tripTabs: { key: TripType; label: string }[] = [
        { key: 'one-way', label: 'One Way' },
        { key: 'round-trip', label: 'Round Trip' },
        { key: 'multi-city', label: 'Multi-City' },
    ];

    const today = new Date().toISOString().split('T')[0];

    return (
        <div
            className="anim-fade-up-7"
            style={{
                maxWidth: '940px',
                width: '100%',
                margin: '0 auto',
                background: 'var(--search-bg)',
                backdropFilter: 'blur(32px) saturate(200%)',
                WebkitBackdropFilter: 'blur(32px) saturate(200%)',
                border: '1px solid var(--border)',
                borderRadius: '20px',
                boxShadow: 'var(--card-shadow), inset 0 1px 0 rgba(255,255,255,0.08)',
                padding: '28px 32px',
                zIndex: 1,
                position: 'relative',
                transition: 'background 0.7s, border-color 0.5s',
            }}
            role="search"
            aria-label="Quick flight search"
        >
            {/* Trip type tabs */}
            <div
                style={{
                    display: 'inline-flex',
                    background: 'var(--input-bg)',
                    borderRadius: '100px',
                    padding: '4px',
                    marginBottom: '22px',
                    border: '1px solid var(--border)',
                }}
                role="tablist"
                aria-label="Trip type"
            >
                {tripTabs.map((tab) => (
                    <button
                        key={tab.key}
                        role="tab"
                        aria-selected={tripType === tab.key}
                        onClick={() => setTripType(tab.key)}
                        style={{
                            fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                            fontSize: '12px',
                            fontWeight: 500,
                            letterSpacing: '0.03em',
                            padding: '7px 18px',
                            borderRadius: '100px',
                            border: 'none',
                            cursor: 'pointer',
                            transition: 'all 0.25s var(--ease-out)',
                            background: tripType === tab.key ? 'var(--accent)' : 'transparent',
                            color: tripType === tab.key ? '#fff' : 'var(--txt-2)',
                            boxShadow: tripType === tab.key ? '0 0 12px var(--accent-glow)' : 'none',
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Input grid */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr auto 1fr 1fr 1fr',
                    gap: '10px',
                    marginBottom: '16px',
                    alignItems: 'center',
                }}
            >
                {/* From */}
                <FloatingInput
                    id="search-from"
                    label="FROM"
                    placeholder="City or airport"
                    value={from}
                    onChange={setFrom}
                    iconEl={<PinIcon />}
                />

                {/* Swap */}
                <button
                    onClick={handleSwap}
                    aria-label="Swap departure and arrival cities"
                    style={{
                        width: '38px',
                        height: '38px',
                        flexShrink: 0,
                        background: 'var(--accent-soft)',
                        border: '1px solid var(--border-active)',
                        borderRadius: '11px',
                        color: 'var(--accent)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        fontSize: '17px',
                        transition: 'transform 0.3s var(--ease-spring)',
                        transform: swapped ? 'rotate(180deg) scale(1.1)' : 'rotate(0deg)',
                    }}
                >
                    ⇄
                </button>

                {/* To */}
                <FloatingInput
                    id="search-to"
                    label="TO"
                    placeholder="City or airport"
                    value={to}
                    onChange={setTo}
                    iconEl={<DestIcon />}
                />

                {/* Departure */}
                <FloatingInput
                    id="search-departure"
                    label="DEPARTURE"
                    type="date"
                    min={today}
                    value={departure}
                    onChange={setDeparture}
                    iconEl={<CalIcon />}
                />

                {/* Passengers */}
                <FloatingInput
                    id="search-passengers"
                    label="PASSENGERS"
                    type="number"
                    min="1"
                    max="9"
                    placeholder="1"
                    value={String(passengers)}
                    onChange={(v) => setPassengers(Number(v))}
                    iconEl={<UserIcon />}
                />
            </div>

            {/* Search button */}
            <button
                onClick={handleSearch}
                aria-label="Search for flights"
                className="search-btn"
                style={{
                    width: '100%',
                    height: '56px',
                    borderRadius: '13px',
                    border: 'none',
                    background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
                    fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                    fontSize: '16px',
                    fontWeight: 600,
                    color: '#fff',
                    letterSpacing: '0.01em',
                    cursor: 'pointer',
                    boxShadow: '0 0 32px var(--accent-glow)',
                    transition: 'transform 0.3s var(--ease-spring), box-shadow 0.3s',
                }}
            >
                Search Flights
            </button>

            {/* Scroll cue */}
            <div
                aria-hidden="true"
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '8px',
                    marginTop: '24px',
                    animation: 'scrollBob 2.2s ease-in-out infinite',
                    opacity: 0.4,
                }}
            >
                <div style={{ width: '1px', height: '24px', background: 'var(--txt-2)' }} />
                <span
                    style={{
                        fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                        fontSize: '10px',
                        fontWeight: 500,
                        letterSpacing: '0.1em',
                        textTransform: 'uppercase',
                        color: 'var(--txt-2)',
                    }}
                >
                    Scroll to Explore
                </span>
            </div>

            <style jsx global>{`
        .search-btn:hover {
          transform: translateY(-2px) scale(1.004) !important;
          box-shadow: 0 0 48px var(--accent-glow) !important;
        }
      `}</style>
        </div>
    );
}

interface FloatingInputProps {
    id: string;
    label: string;
    placeholder?: string;
    value?: string;
    onChange?: (val: string) => void;
    type?: string;
    icon?: string;
    iconEl?: React.ReactNode;
    min?: string;
    max?: string;
}

function FloatingInput({ id, label, placeholder, value, onChange, type = 'text', icon, iconEl, min, max }: FloatingInputProps) {
    const [focused, setFocused] = useState(false);
    return (
        <div style={{ position: 'relative', height: '64px' }}>
            <label
                htmlFor={id}
                style={{
                    position: 'absolute',
                    top: '11px',
                    left: '16px',
                    fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                    fontSize: '10px',
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: 'var(--txt-3)',
                    zIndex: 1,
                    pointerEvents: 'none',
                }}
            >
                {label}
            </label>
            <input
                id={id}
                type={type}
                placeholder={placeholder}
                value={value}
                min={min}
                max={max}
                onChange={(e) => onChange?.(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    background: focused ? 'var(--accent-soft)' : 'var(--input-bg)',
                    border: focused ? '1px solid var(--border-active)' : '1px solid var(--border)',
                    borderRadius: '12px',
                    padding: '28px 42px 10px 16px',
                    fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                    fontSize: '15px',
                    fontWeight: 500,
                    color: 'var(--txt-1)',
                    outline: 'none',
                    transition: 'all 0.25s',
                    boxShadow: focused ? '0 0 0 3px var(--accent-soft)' : 'none',
                }}
            />
            {(icon || iconEl) && (
                <span
                    aria-hidden="true"
                    style={{
                        position: 'absolute',
                        right: '14px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        fontSize: '14px',
                        color: 'var(--accent)',
                        pointerEvents: 'none',
                        opacity: 0.6,
                    }}
                >
                    {iconEl || icon}
                </span>
            )}
        </div>
    );
}
