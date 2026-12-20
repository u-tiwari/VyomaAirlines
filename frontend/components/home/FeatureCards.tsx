'use client';

import { useTheme } from '@/lib/contexts/ThemeContext';

// SVG icons for features
const FeatureIcons = {
  shield: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
  ),
  zap: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  ticket: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2z"/>
      <line x1="9" y1="2" x2="9" y2="22"/>
    </svg>
  ),
  map: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/>
      <line x1="8" y1="2" x2="8" y2="18"/>
      <line x1="16" y1="6" x2="16" y2="22"/>
    </svg>
  ),
  bell: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  ),
  refresh: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10"/>
      <polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
};

const features = [
  {
    iconKey: 'shield' as const,
    title: 'Bank-Grade Security',
    desc: '256-bit SSL on every transaction. Your data and money are always safe.',
    accent: '#3b82f6',
  },
  {
    iconKey: 'zap' as const,
    title: 'Real-Time Updates',
    desc: 'Gate changes, delays, and alerts pushed to your device instantly.',
    accent: '#f59e0b',
  },
  {
    iconKey: 'ticket' as const,
    title: 'Instant Digital Tickets',
    desc: 'Boarding pass delivered the moment you book — no queues, no waiting.',
    accent: '#22c55e',
  },
  {
    iconKey: 'map' as const,
    title: 'Interactive Seat Maps',
    desc: 'Pick your exact seat with live availability shown in real time.',
    accent: '#8b5cf6',
  },
  {
    iconKey: 'bell' as const,
    title: 'Smart Price Alerts',
    desc: 'We watch your routes and notify you the moment fares drop.',
    accent: '#ec4899',
  },
  {
    iconKey: 'refresh' as const,
    title: 'Flexible Rebooking',
    desc: 'Cancel or rebook in one tap. Life changes — your booking can too.',
    accent: '#14b8a6',
  },
];

export default function FeatureCards() {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  return (
    <section
      aria-label="Platform features"
      style={{ padding: '80px 48px', maxWidth: '1120px', margin: '0 auto' }}
    >
      <div style={{ textAlign: 'center', marginBottom: '52px' }}>
        <p style={{
          fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
          fontSize: '11px', fontWeight: 700, letterSpacing: '0.15em',
          textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '12px',
        }}>
          Why Vyoma
        </p>
        <h2 style={{
          fontFamily: isLight
            ? 'var(--font-playfair, Playfair Display, serif)'
            : 'var(--font-syne, Syne, sans-serif)',
          fontSize: 'clamp(30px, 4vw, 50px)',
          fontWeight: isLight ? 700 : 800,
          letterSpacing: isLight ? '-0.02em' : '-0.03em',
          color: 'var(--txt-1)',
          lineHeight: 1.1,
        }}>
          Built Different
        </h2>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '18px',
      }}>
        {features.map((f, i) => (
          <FeatureCard key={f.title} feature={f} index={i} isLight={isLight} />
        ))}
      </div>
    </section>
  );
}

function FeatureCard({
  feature, index, isLight,
}: {
  feature: (typeof features)[0];
  index: number;
  isLight: boolean;
}) {
  return (
    <div
      className="reveal-item vyoma-card feature-card"
      style={{
        padding: '28px 26px',
        transitionDelay: `${index * 0.07}s`,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Accent glow in corner */}
      <div aria-hidden="true" style={{
        position: 'absolute', top: -30, right: -30,
        width: '100px', height: '100px',
        borderRadius: '50%',
        background: feature.accent,
        opacity: isLight ? 0.05 : 0.07,
        filter: 'blur(20px)',
        pointerEvents: 'none',
      }} />

      {/* Icon box */}
      <div
        className="feature-icon"
        style={{
          width: '48px', height: '48px',
          borderRadius: '14px',
          background: `${feature.accent}15`,
          border: `1px solid ${feature.accent}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: feature.accent,
          marginBottom: '18px',
          transition: 'transform 0.35s cubic-bezier(0.34,1.56,0.64,1)',
        }}
        aria-hidden="true"
      >
        {FeatureIcons[feature.iconKey]}
      </div>

      <h3 style={{
        fontFamily: isLight
          ? 'var(--font-playfair, Playfair Display, serif)'
          : 'var(--font-syne, Syne, sans-serif)',
        fontSize: '16px', fontWeight: 700,
        color: 'var(--txt-1)', marginBottom: '8px',
        letterSpacing: isLight ? '-0.01em' : '-0.02em',
      }}>
        {feature.title}
      </h3>

      <p style={{
        fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
        fontSize: '13.5px', fontWeight: 400,
        color: 'var(--txt-2)', lineHeight: 1.7,
      }}>
        {feature.desc}
      </p>

      <style jsx global>{`
        .feature-card:hover .feature-icon {
          transform: scale(1.1) rotate(-6deg) !important;
        }
        .feature-card:hover {
          transform: translateY(-6px) !important;
        }
      `}</style>
    </div>
  );
}
