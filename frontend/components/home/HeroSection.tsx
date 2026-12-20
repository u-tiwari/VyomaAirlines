'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useTheme } from '@/lib/contexts/ThemeContext';

const ROUTES = [
    'Delhi → Mumbai',
    'Mumbai → Dubai',
    'Bangalore → Singapore',
    'Kochi → Frankfurt',
    'Delhi → London',
    'Chennai → Singapore',
    'Hyderabad → London',
];

function useTypewriter(words: string[]) {
    const [text, setText] = useState('');
    const [wordIndex, setWordIndex] = useState(0);
    const [isDeleting, setIsDeleting] = useState(false);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const currentWord = words[wordIndex % words.length];

        const tick = () => {
            if (isDeleting) {
                setText((prev) => prev.slice(0, -1));
                if (text.length <= 1) {
                    setIsDeleting(false);
                    setWordIndex((i) => (i + 1) % words.length);
                    timeoutRef.current = setTimeout(tick, 380);
                    return;
                }
                timeoutRef.current = setTimeout(tick, 28);
            } else {
                setText(currentWord.slice(0, text.length + 1));
                if (text.length + 1 === currentWord.length) {
                    timeoutRef.current = setTimeout(() => setIsDeleting(true), 2200);
                    return;
                }
                timeoutRef.current = setTimeout(tick, 58);
            }
        };

        timeoutRef.current = setTimeout(tick, 100);
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [text, isDeleting, wordIndex, words]);

    return text;
}

// Ashoka Chakra Watermark (light mode only)
function ChakraWatermark() {
    const spokes = Array.from({ length: 24 }, (_, i) => i * 15);
    return (
        <div
            aria-hidden="true"
            style={{
                position: 'absolute',
                top: '50%',
                right: '-100px',
                transform: 'translateY(-50%)',
                opacity: 0.025,
                pointerEvents: 'none',
                zIndex: 0,
            }}
        >
            <svg
                width="600"
                height="600"
                viewBox="0 0 600 600"
                fill="none"
                style={{ animation: 'chakraRotateSlow 60s linear infinite' }}
            >
                <circle cx="300" cy="300" r="280" stroke="#000080" strokeWidth="8" />
                {spokes.map((angle) => (
                    <line
                        key={angle}
                        x1="300"
                        y1="300"
                        x2="300"
                        y2="28"
                        stroke="#000080"
                        strokeWidth="3"
                        transform={`rotate(${angle}, 300, 300)`}
                    />
                ))}
                <circle cx="300" cy="300" r="30" fill="#000080" />
                <circle cx="300" cy="300" r="50" fill="none" stroke="#000080" strokeWidth="6" />
            </svg>
        </div>
    );
}

export default function HeroSection() {
    const { theme } = useTheme();
    const typewriterText = useTypewriter(ROUTES);
    const isLight = theme === 'light';

    return (
        <section
            id="hero"
            aria-label="Hero section"
            style={{
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                padding: '80px 24px 48px',
                position: 'relative',
                zIndex: 1,
                overflow: 'hidden',
            }}
        >
            {/* Chakra watermark — light mode only */}
            {isLight && <ChakraWatermark />}

            {/* Background VYOMA word */}
            <div
                aria-hidden="true"
                style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -55%)',
                    fontFamily: 'var(--font-syne, Syne, sans-serif)',
                    fontSize: 'clamp(100px, 16vw, 240px)',
                    fontWeight: 800,
                    color: isLight ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.02)',
                    letterSpacing: '-0.04em',
                    userSelect: 'none',
                    pointerEvents: 'none',
                    zIndex: 0,
                    whiteSpace: 'nowrap',
                }}
            >
                VYOMA
            </div>

            {/* Content */}
            <div style={{ position: 'relative', zIndex: 1, maxWidth: '800px', width: '100%' }}>
                {/* Live badge */}
                <div
                    className="anim-fade-up-2"
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: '100px',
                        padding: '7px 16px',
                        marginBottom: '28px',
                        backdropFilter: 'blur(12px)',
                        WebkitBackdropFilter: 'blur(12px)',
                    }}
                >
                    <span
                        style={{
                            width: '7px',
                            height: '7px',
                            borderRadius: '50%',
                            background: 'var(--green)',
                            animation: 'pulse 2s ease-in-out infinite',
                            flexShrink: 0,
                        }}
                        aria-hidden="true"
                    />
                    <span
                        style={{
                            fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                            fontSize: '11px',
                            fontWeight: 500,
                            letterSpacing: '0.08em',
                            textTransform: 'uppercase',
                            color: 'var(--txt-2)',
                        }}
                    >
                        Live Flights · 500+ Destinations
                    </span>
                </div>

                {/* Headline */}
                <h1
                    className="anim-fade-up-3"
                    style={{
                        fontFamily: isLight
                            ? 'var(--font-playfair, Playfair Display, Georgia, serif)'
                            : 'var(--font-syne, Syne, sans-serif)',
                        fontSize: isLight ? 'clamp(46px, 6.5vw, 82px)' : 'clamp(50px, 7.5vw, 92px)',
                        fontWeight: isLight ? 700 : 800,
                        letterSpacing: isLight ? '-0.02em' : '-0.03em',
                        lineHeight: 1.1,
                        color: 'var(--txt-1)',
                        marginBottom: '20px',
                    }}
                >
                    Your{' '}
                    <span className="hero-gradient-word">
                        Journey
                    </span>
                    <br />
                    Begins Here
                </h1>

                {/* Typewriter */}
                <div
                    className="anim-fade-up-4"
                    style={{
                        fontFamily: 'var(--font-dm-mono, DM Mono, monospace)',
                        fontSize: 'clamp(15px, 2.2vw, 22px)',
                        color: 'var(--accent-2)',
                        marginBottom: '20px',
                        minHeight: '32px',
                    }}
                    aria-live="polite"
                    aria-atomic="true"
                >
                    {typewriterText}
                    <span
                        aria-hidden="true"
                        style={{
                            display: 'inline-block',
                            marginLeft: '2px',
                            animation: 'blink 1s step-end infinite',
                            color: 'var(--accent-2)',
                        }}
                    >
                        |
                    </span>
                </div>

                {/* Subtext */}
                <p
                    className="anim-fade-up-5"
                    style={{
                        fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                        fontSize: 'clamp(14px, 1.5vw, 17px)',
                        color: 'var(--txt-2)',
                        maxWidth: '460px',
                        margin: '0 auto 36px',
                        lineHeight: 1.75,
                        fontStyle: isLight ? 'italic' : 'normal',
                    }}
                >
                    Book flights across 500+ destinations. Real-time prices, instant
                    boarding passes, and a booking experience built for India.
                </p>

                {/* CTA Buttons */}
                <div
                    className="anim-fade-up-6"
                    style={{
                        display: 'flex',
                        gap: '14px',
                        justifyContent: 'center',
                        flexWrap: 'wrap',
                    }}
                >
                    <Link
                        href="/flights/search"
                        aria-label="Book a flight now"
                        style={{
                            fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                            fontSize: '15px',
                            fontWeight: 600,
                            color: '#fff',
                            textDecoration: 'none',
                            padding: '15px 38px',
                            borderRadius: '13px',
                            background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
                            backgroundSize: '200% 200%',
                            boxShadow: '0 0 40px var(--accent-glow), 0 4px 20px rgba(0,0,0,0.25)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            transition: 'transform 0.3s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.3s',
                        }}
                        className="btn-primary"
                    >
                    Book Now
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: 4 }}>
                      <path d="M5 12h14M12 5l7 7-7 7"/>
                    </svg>
                    </Link>
                    <a
                        href="#routes"
                        style={{
                            fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                            fontSize: '15px',
                            fontWeight: 500,
                            color: 'var(--txt-1)',
                            textDecoration: 'none',
                            padding: '15px 38px',
                            borderRadius: '13px',
                            background: 'var(--surface)',
                            border: '1px solid var(--border)',
                            backdropFilter: 'blur(12px)',
                            WebkitBackdropFilter: 'blur(12px)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            transition: 'border-color 0.25s, color 0.25s, transform 0.3s cubic-bezier(0.34,1.56,0.64,1)',
                        }}
                        className="btn-secondary"
                    >
                        Explore Routes
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12h14M12 5l7 7-7 7"/>
                        </svg>
                    </a>
                </div>
            </div>

            <style jsx global>{`
        .btn-primary:hover {
          transform: translateY(-3px) !important;
          box-shadow: 0 0 60px var(--accent-glow), 0 8px 30px rgba(0,0,0,0.3) !important;
        }
        .btn-secondary:hover {
          border-color: var(--border-active) !important;
          color: var(--accent) !important;
          transform: translateY(-2px) !important;
        }
      `}</style>
        </section>
    );
}
