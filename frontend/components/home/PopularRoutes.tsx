'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/lib/contexts/ThemeContext';

const routes = [
  {
    from: 'DEL', to: 'DXB',
    fullNameFrom: 'Delhi (DEL)', fullNameTo: 'Dubai (DXB)',
    city: 'Dubai', country: 'UAE',
    price: '₹14,500',
    tagline: 'Golden City',
    // A premium SVG destination icon instead of emoji
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
        <polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    ),
    badge: 'TRENDING',
    badgeColor: '#f97316',
    accent: '#c77b0f',
    gradient: 'linear-gradient(135deg, #1a0e00 0%, #3d2200 60%, #5c3500 100%)',
    gradientLight: 'linear-gradient(135deg, #fff8ed 0%, #ffecce 100%)',
    borderColor: 'rgba(199,123,15,0.25)',
  },
  {
    from: 'BOM', to: 'SIN',
    fullNameFrom: 'Mumbai (BOM)', fullNameTo: 'Singapore (SIN)',
    city: 'Singapore', country: 'SGP',
    price: '₹22,000',
    tagline: 'The Lion City',
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <line x1="2" y1="12" x2="22" y2="12"/>
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
      </svg>
    ),
    badge: null,
    badgeColor: null,
    accent: '#0ea5e9',
    gradient: 'linear-gradient(135deg, #00101a 0%, #002240 60%, #003366 100%)',
    gradientLight: 'linear-gradient(135deg, #edf8ff 0%, #cce8ff 100%)',
    borderColor: 'rgba(14,165,233,0.2)',
  },
  {
    from: 'DEL', to: 'LHR',
    fullNameFrom: 'Delhi (DEL)', fullNameTo: 'London (LHR)',
    city: 'London', country: 'GBR',
    price: '₹42,500',
    tagline: 'The Great Capital',
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      </svg>
    ),
    badge: 'PREMIUM',
    badgeColor: '#a855f7',
    accent: '#8b5cf6',
    gradient: 'linear-gradient(135deg, #0d0820 0%, #1e0f3c 60%, #2d1560 100%)',
    gradientLight: 'linear-gradient(135deg, #f5f0ff 0%, #e8d8ff 100%)',
    borderColor: 'rgba(139,92,246,0.2)',
  },
  {
    from: 'BOM', to: 'DOH',
    fullNameFrom: 'Mumbai (BOM)', fullNameTo: 'Doha (DOH)',
    city: 'Doha', country: 'QAT',
    price: '₹18,200',
    tagline: 'Pearl of the Gulf',
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
      </svg>
    ),
    badge: null,
    badgeColor: null,
    accent: '#22c55e',
    gradient: 'linear-gradient(135deg, #00140a 0%, #002a14 60%, #003d1e 100%)',
    gradientLight: 'linear-gradient(135deg, #edfff5 0%, #ccffdd 100%)',
    borderColor: 'rgba(34,197,94,0.2)',
  },
  {
    from: 'BLR', to: 'FRA',
    fullNameFrom: 'Bangalore (BLR)', fullNameTo: 'Frankfurt (FRA)',
    city: 'Frankfurt', country: 'DEU',
    price: '₹38,750',
    tagline: 'Heart of Europe',
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
        <circle cx="12" cy="10" r="3"/>
      </svg>
    ),
    badge: 'NEW',
    badgeColor: '#3b82f6',
    accent: '#3b82f6',
    gradient: 'linear-gradient(135deg, #030d1a 0%, #071a35 60%, #0a2653 100%)',
    gradientLight: 'linear-gradient(135deg, #eef5ff 0%, #d0e6ff 100%)',
    borderColor: 'rgba(59,130,246,0.2)',
  },
];

export default function PopularRoutes() {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  return (
    <section
      id="routes"
      aria-label="Popular flight routes"
      style={{ padding: '80px 0 80px 48px', maxWidth: '1120px', margin: '0 auto' }}
    >
      {/* Header */}
      <div style={{ marginBottom: '36px', paddingRight: '48px' }}>
        <p style={{
          fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
          fontSize: '11px', fontWeight: 700,
          letterSpacing: '0.15em', textTransform: 'uppercase',
          color: 'var(--accent)', marginBottom: '10px',
        }}>
          Popular Routes
        </p>
        <h2 style={{
          fontFamily: isLight
            ? 'var(--font-playfair, Playfair Display, serif)'
            : 'var(--font-syne, Syne, sans-serif)',
          fontSize: 'clamp(30px, 4vw, 48px)',
          fontWeight: isLight ? 700 : 800,
          letterSpacing: isLight ? '-0.02em' : '-0.03em',
          color: 'var(--txt-1)',
          lineHeight: 1.1,
        }}>
          Where Will You Go?
        </h2>
        <p style={{
          marginTop: '10px',
          fontFamily: 'var(--font-dm-sans)',
          fontSize: '14px',
          color: 'var(--txt-2)',
        }}>
          Curated hand-picked routes — click any destination to book instantly.
        </p>
      </div>

      {/* Horizontal scroll strip */}
      <div
        className="scrollbar-hide"
        style={{ display: 'flex', gap: '14px', overflowX: 'auto', paddingRight: '48px', paddingBottom: '8px' }}
      >
        {routes.map((route, i) => (
          <RouteCard key={route.city} route={route} index={i} isLight={isLight} />
        ))}
      </div>
    </section>
  );
}

function RouteCard({ route, index, isLight }: { route: (typeof routes)[0]; index: number; isLight: boolean }) {
  const router = useRouter();
  const [hovered, setHovered] = useState(false);

  const handleClick = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];
    const params = new URLSearchParams({
      origin: route.fullNameFrom,
      destination: route.fullNameTo,
      date: dateStr,
      passengers: '1',
      class: 'economy',
    });
    router.push(`/flights/search?${params.toString()}`);
  };

  return (
    <button
      className="reveal-item"
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: '200px',
        minWidth: '200px',
        height: '280px',
        borderRadius: '20px',
        overflow: 'hidden',
        position: 'relative',
        flexShrink: 0,
        background: isLight ? route.gradientLight : route.gradient,
        border: `1px solid ${hovered ? route.accent + '55' : route.borderColor}`,
        cursor: 'pointer',
        padding: 0,
        transitionDelay: `${index * 0.07}s`,
        textAlign: 'left',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        // Hover: lift + scale + glow
        transform: hovered ? 'translateY(-10px) scale(1.03)' : 'translateY(0) scale(1)',
        boxShadow: hovered
          ? `0 24px 56px ${route.accent}40, 0 0 0 1.5px ${route.accent}33`
          : '0 4px 20px rgba(0,0,0,0.18)',
        transition: 'transform 0.35s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.35s ease, border-color 0.25s',
      }}
      aria-label={`Book flight from ${route.from} to ${route.city}`}
    >
      {/* Shimmer overlay on hover */}
      <div style={{
        position: 'absolute', inset: 0, borderRadius: '20px',
        background: `radial-gradient(circle at 60% 20%, ${route.accent}18 0%, transparent 70%)`,
        opacity: hovered ? 1 : 0,
        transition: 'opacity 0.35s ease',
        pointerEvents: 'none',
        zIndex: 0,
      }} />

      {/* Top section: icon */}
      <div style={{
        padding: '22px 20px 0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        position: 'relative', zIndex: 1,
      }}>
        <div style={{
          width: '52px', height: '52px',
          borderRadius: '14px',
          background: isLight ? `rgba(0,0,0,0.06)` : `${route.accent}18`,
          border: `1px solid ${route.accent}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: route.accent,
          transform: hovered ? 'scale(1.1) rotate(-4deg)' : 'scale(1) rotate(0deg)',
          transition: 'transform 0.35s cubic-bezier(0.34,1.56,0.64,1)',
          boxShadow: hovered ? `0 0 16px ${route.accent}44` : 'none',
        }}>
          {route.icon}
        </div>

        {route.badge && (
          <span style={{
            fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em',
            color: '#fff',
            background: route.badgeColor || route.accent,
            borderRadius: '100px',
            padding: '3px 8px',
            fontFamily: 'var(--font-dm-sans)',
            boxShadow: hovered ? `0 2px 8px ${route.badgeColor || route.accent}55` : 'none',
            transition: 'box-shadow 0.25s',
          }}>
            {route.badge}
          </span>
        )}
      </div>

      {/* Bottom section: info */}
      <div style={{ padding: '0 20px 22px', position: 'relative', zIndex: 1 }}>
        <div style={{
          fontFamily: 'var(--font-dm-mono, DM Mono, monospace)',
          fontSize: '10px', letterSpacing: '0.1em',
          color: route.accent, opacity: hovered ? 1 : 0.7,
          marginBottom: '4px', transition: 'opacity 0.25s',
        }}>
          {route.from} → {route.to}
        </div>

        <div style={{
          fontFamily: 'var(--font-syne, Syne, sans-serif)',
          fontSize: '22px', fontWeight: 800, letterSpacing: '-0.02em',
          color: isLight ? '#1a0f04' : '#fff',
          lineHeight: 1.1, marginBottom: '2px',
        }}>
          {route.city}
        </div>

        <div style={{
          fontFamily: 'var(--font-dm-sans)',
          fontSize: '11px',
          color: isLight ? 'rgba(80,50,10,0.55)' : 'rgba(200,215,255,0.45)',
          marginBottom: '14px', fontStyle: 'italic',
        }}>
          {route.tagline}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{
              fontSize: '10px',
              color: isLight ? 'rgba(80,50,10,0.5)' : 'rgba(200,215,255,0.35)',
              fontFamily: 'var(--font-dm-sans)', marginBottom: '1px',
            }}>from</div>
            <div style={{
              fontFamily: 'var(--font-dm-mono, monospace)',
              fontSize: '16px', fontWeight: 700, color: route.accent,
            }}>
              {route.price}
            </div>
          </div>

          <div style={{
            width: '34px', height: '34px', borderRadius: '10px',
            background: route.accent,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: hovered ? `0 6px 20px ${route.accent}66` : `0 3px 10px ${route.accent}33`,
            transform: hovered ? 'translateX(3px)' : 'translateX(0)',
            transition: 'box-shadow 0.25s, transform 0.3s cubic-bezier(0.34,1.56,0.64,1)',
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </div>
        </div>
      </div>
    </button>
  );
}


