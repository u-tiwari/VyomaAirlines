'use client';

import Link from 'next/link';
import { useTheme } from '@/lib/contexts/ThemeContext';

const flights = [
    {
        airline: 'Air India',
        code: 'AI-202',
        from: '06:30',
        to: '09:15',
        fromCode: 'DEL',
        toCode: 'BOM',
        duration: '2h 45m',
        stops: 'Non-stop',
        price: '₹4,250',
        isBest: true,
    },
    {
        airline: 'IndiGo',
        code: '6E-441',
        from: '10:50',
        to: '13:05',
        fromCode: 'DEL',
        toCode: 'BOM',
        duration: '2h 15m',
        stops: 'Non-stop',
        price: '₹3,899',
        isBest: false,
    },
    {
        airline: 'Vistara',
        code: 'UK-977',
        from: '14:20',
        to: '19:40',
        fromCode: 'DEL',
        toCode: 'BOM',
        duration: '5h 20m',
        stops: '1 Stop',
        price: '₹2,700',
        isBest: false,
    },
];

export default function FlightResults() {
    const { theme } = useTheme();
    const isLight = theme === 'light';

    return (
        <section
            aria-label="Sample flight results"
            style={{ padding: '80px 48px', maxWidth: '1120px', margin: '0 auto' }}
        >
            {/* Eyebrow + title */}
            <div style={{ textAlign: 'center', marginBottom: '48px' }}>
                <p
                    style={{
                        fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                        fontSize: '11px',
                        fontWeight: 700,
                        letterSpacing: '0.15em',
                        textTransform: 'uppercase',
                        color: 'var(--accent)',
                        marginBottom: '12px',
                    }}
                >
                    Live Pricing
                </p>
                <h2
                    style={{
                        fontFamily: isLight
                            ? 'var(--font-playfair, Playfair Display, serif)'
                            : 'var(--font-syne, Syne, sans-serif)',
                        fontSize: 'clamp(30px, 4vw, 50px)',
                        fontWeight: isLight ? 700 : 800,
                        letterSpacing: isLight ? '-0.02em' : '-0.03em',
                        color: 'var(--txt-1)',
                    }}
                >
                    Delhi → Mumbai
                </h2>
            </div>

            {/* Results */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {flights.map((flight, i) => (
                    <FlightCard key={flight.code} flight={flight} index={i} isLight={isLight} />
                ))}
            </div>
        </section>
    );
}

function FlightCard({
    flight,
    index,
    isLight,
}: {
    flight: (typeof flights)[0];
    index: number;
    isLight: boolean;
}) {
    return (
        <div
            className="reveal-item vyoma-card flight-card"
            style={{
                padding: '20px 28px',
                display: 'grid',
                gridTemplateColumns: 'auto 1fr auto auto',
                alignItems: 'center',
                gap: '24px',
                transitionDelay: `${index * 0.1}s`,
            }}
        >
            {/* Airline icon */}
            <div
                style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: 'var(--accent-soft)',
                    border: '1px solid var(--border-active)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '10px',
                    fontFamily: 'var(--font-dm-mono, DM Mono, monospace)',
                    fontWeight: 500,
                    color: 'var(--accent)',
                    flexShrink: 0,
                    textAlign: 'center',
                    lineHeight: 1.3,
                }}
                aria-label={flight.airline}
            >
                ✈
            </div>

            {/* Times + duration bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ textAlign: 'left' }}>
                    <p
                        style={{
                            fontFamily: 'var(--font-dm-mono, DM Mono, monospace)',
                            fontSize: '22px',
                            fontWeight: 500,
                            color: 'var(--txt-1)',
                            lineHeight: 1,
                        }}
                    >
                        {flight.from}
                    </p>
                    <p
                        style={{
                            fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                            fontSize: '11px',
                            color: 'var(--txt-2)',
                        }}
                    >
                        {flight.fromCode}
                    </p>
                </div>

                <div
                    style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '4px',
                    }}
                >
                    <p
                        style={{
                            fontFamily: 'var(--font-dm-mono, DM Mono, monospace)',
                            fontSize: '11px',
                            color: 'var(--txt-3)',
                            letterSpacing: '0.04em',
                        }}
                    >
                        {flight.duration}
                    </p>
                    <div
                        style={{ display: 'flex', alignItems: 'center', width: '100%', gap: '4px' }}
                        aria-hidden="true"
                    >
                        <div style={{ flex: 1, height: '1px', background: 'var(--sep)' }} />
                        <span style={{ fontSize: '12px', color: 'var(--accent)', flexShrink: 0 }}>✈</span>
                        <div style={{ flex: 1, height: '1px', background: 'var(--sep)' }} />
                    </div>
                    <div
                        style={{
                            fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                            fontSize: '10px',
                            color: 'var(--txt-3)',
                            background: 'var(--surface)',
                            border: '1px solid var(--border)',
                            borderRadius: '100px',
                            padding: '2px 10px',
                        }}
                    >
                        {flight.stops}
                    </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                    <p
                        style={{
                            fontFamily: 'var(--font-dm-mono, DM Mono, monospace)',
                            fontSize: '22px',
                            fontWeight: 500,
                            color: 'var(--txt-1)',
                            lineHeight: 1,
                        }}
                    >
                        {flight.to}
                    </p>
                    <p
                        style={{
                            fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                            fontSize: '11px',
                            color: 'var(--txt-2)',
                        }}
                    >
                        {flight.toCode}
                    </p>
                </div>
            </div>

            {/* Price */}
            <div style={{ textAlign: 'right' }}>
                {flight.isBest && (
                    <p
                        style={{
                            fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                            fontSize: '10px',
                            fontWeight: 600,
                            color: 'var(--gold)',
                            marginBottom: '2px',
                        }}
                    >
                        ⭐ Best Value
                    </p>
                )}
                <p
                    style={{
                        fontFamily: 'var(--font-dm-mono, DM Mono, monospace)',
                        fontSize: '24px',
                        fontWeight: 500,
                        color: flight.isBest ? 'var(--gold)' : 'var(--txt-1)',
                    }}
                >
                    {flight.price}
                </p>
                <p
                    style={{
                        fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                        fontSize: '10px',
                        color: 'var(--txt-3)',
                    }}
                >
                    per person
                </p>
            </div>

            {/* Book button */}
            <Link
                href="/flights/search"
                aria-label={`Book ${flight.airline} flight for ${flight.price}`}
                style={{
                    fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#fff',
                    background: 'var(--accent)',
                    borderRadius: '10px',
                    padding: '10px 22px',
                    textDecoration: 'none',
                    display: 'inline-block',
                    boxShadow: '0 0 20px var(--accent-glow)',
                    transition: 'transform 0.25s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.25s',
                    flexShrink: 0,
                    whiteSpace: 'nowrap',
                }}
                className="book-btn"
            >
                Book
            </Link>

            <style jsx global>{`
        .book-btn:hover { transform: scale(1.06) !important; }
        .flight-card:hover { transform: translateY(-4px) !important; }
      `}</style>
        </div>
    );
}
