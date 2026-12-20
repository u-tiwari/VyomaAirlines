'use client';

import { useTheme } from '@/lib/contexts/ThemeContext';

const steps = [
    {
        num: '01',
        title: 'Search Your Route',
        desc: 'Origin, destination, dates. Compare 200+ airlines instantly with live pricing.',
    },
    {
        num: '02',
        title: 'Pick & Customise',
        desc: 'Flights, seats, add-ons. One smooth, uninterrupted flow from search to payment.',
    },
    {
        num: '03',
        title: 'Fly with Confidence',
        desc: 'Secure payment, instant boarding pass, and live updates until you land.',
    },
];

export default function HowItWorks() {
    const { theme } = useTheme();
    const isLight = theme === 'light';

    return (
        <section
            aria-label="How Vyoma works"
            style={{ padding: '80px 48px', maxWidth: '1120px', margin: '0 auto' }}
        >
            {/* Eyebrow + title */}
            <div style={{ textAlign: 'center', marginBottom: '64px' }}>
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
                    How It Works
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
                    Three Steps to Takeoff
                </h2>
            </div>

            {/* Steps */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '48px',
                    position: 'relative',
                }}
            >
                {/* Connecting line */}
                <div
                    aria-hidden="true"
                    style={{
                        position: 'absolute',
                        top: '40px',
                        left: '16.6%',
                        right: '16.6%',
                        height: '1px',
                        background: 'linear-gradient(to right, transparent, var(--sep), var(--sep), transparent)',
                    }}
                />

                {steps.map((step, i) => (
                    <div
                        key={step.num}
                        className="reveal-item"
                        style={{ transitionDelay: `${i * 0.12}s` }}
                    >
                        {/* Ghost step number */}
                        <p
                            aria-hidden="true"
                            style={{
                                fontFamily: 'var(--font-syne, Syne, sans-serif)',
                                fontSize: '80px',
                                fontWeight: 800,
                                color: 'var(--step-num-color)',
                                lineHeight: 1,
                                marginBottom: '12px',
                                letterSpacing: '-0.04em',
                                userSelect: 'none',
                            }}
                        >
                            {step.num}
                        </p>
                        <h3
                            style={{
                                fontFamily: isLight
                                    ? 'var(--font-playfair, Playfair Display, serif)'
                                    : 'var(--font-syne, Syne, sans-serif)',
                                fontSize: '19px',
                                fontWeight: 700,
                                color: 'var(--txt-1)',
                                marginBottom: '12px',
                                letterSpacing: isLight ? '-0.01em' : '-0.02em',
                            }}
                        >
                            {step.title}
                        </h3>
                        <p
                            style={{
                                fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                                fontSize: '14px',
                                fontWeight: 400,
                                color: 'var(--txt-2)',
                                lineHeight: 1.75,
                            }}
                        >
                            {step.desc}
                        </p>
                    </div>
                ))}
            </div>
        </section>
    );
}
