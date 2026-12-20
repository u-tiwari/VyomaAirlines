'use client';

import { useTheme } from '@/lib/contexts/ThemeContext';

const stats = [
    { value: '500', unit: '+', label: 'Destinations Worldwide' },
    { value: '2M', unit: '+', label: 'Happy Travellers' },
    { value: '99', unit: '%', label: 'On-time Performance' },
    { value: '24', unit: '/7', label: 'Live Support' },
];

export default function StatsStrip() {
    const { theme } = useTheme();
    const isLight = theme === 'light';

    return (
        <section
            aria-label="Platform statistics"
            style={{
                padding: '80px 48px',
                maxWidth: '1120px',
                margin: '0 auto',
            }}
        >
            {/* Eyebrow */}
            <p
                style={{
                    fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.15em',
                    textTransform: 'uppercase',
                    color: 'var(--accent)',
                    textAlign: 'center',
                    marginBottom: '12px',
                }}
            >
                By the Numbers
            </p>

            {/* Grid */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '16px',
                }}
            >
                {stats.map((stat, i) => (
                    <div
                        key={stat.label}
                        className="reveal-item vyoma-card"
                        style={{
                            padding: '32px 24px',
                            textAlign: 'center',
                            transitionDelay: `${i * 0.1}s`,
                        }}
                    >
                        <div
                            style={{
                                fontFamily: isLight
                                    ? 'var(--font-playfair, Playfair Display, serif)'
                                    : 'var(--font-syne, Syne, sans-serif)',
                                fontSize: '38px',
                                fontWeight: isLight ? 700 : 800,
                                fontStyle: isLight ? 'italic' : 'normal',
                                color: 'var(--txt-1)',
                                lineHeight: 1,
                                marginBottom: '8px',
                                display: 'flex',
                                alignItems: 'baseline',
                                justifyContent: 'center',
                                gap: '2px',
                            }}
                        >
                            {stat.value}
                            <span
                                style={{
                                    fontSize: '22px',
                                    color: 'var(--accent)',
                                    fontStyle: 'normal',
                                }}
                            >
                                {stat.unit}
                            </span>
                        </div>
                        <p
                            style={{
                                fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                                fontSize: '13px',
                                color: 'var(--txt-2)',
                                lineHeight: 1.5,
                            }}
                        >
                            {stat.label}
                        </p>
                    </div>
                ))}
            </div>
        </section>
    );
}
