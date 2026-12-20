'use client';

import { useEffect } from 'react';
import {
  HeroSection,
  RouteMap,
  SearchPanel,
  StatsStrip,
  FeatureCards,
  PopularRoutes,
  FlightResults,
  HowItWorks,
  IndiaBadge,
} from '@/components/home';

export default function HomePage() {
  // IntersectionObserver for scroll reveals
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.1 }
    );

    const items = document.querySelectorAll('.reveal-item');
    items.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* ── Fixed background layers ── */}

      {/* 1. Dot grid */}
      <div className="dot-grid" aria-hidden="true" />

      {/* 2. Grain noise (dark mode only — CSS hides in light) */}
      <div className="grain-noise" aria-hidden="true">
        <svg
          style={{
            position: 'fixed',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
          }}
        >
          <filter id="grain-filter">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.9"
              numOctaves="4"
              stitchTiles="stitch"
            />
          </filter>
          <rect
            width="100%"
            height="100%"
            filter="url(#grain-filter)"
            opacity="0.04"
          />
        </svg>
      </div>

      {/* 3. Ambient orbs */}
      <div className="orb orb-1" aria-hidden="true" />
      <div className="orb orb-2" aria-hidden="true" />

      {/* 4. Flag ribbon (light mode only — CSS shows on [data-theme="light"]) */}
      <div className="flag-ribbon" aria-hidden="true" />

      {/* ── Page content ── */}
      <main id="main-content" style={{ position: 'relative', zIndex: 1 }}>
        {/* Hero */}
        <HeroSection />

        {/* Search panel — positioned just below hero center */}
        <div
          style={{
            maxWidth: '1000px',
            margin: '-40px auto 0',
            padding: '0 24px',
            position: 'relative',
            zIndex: 2,
          }}
        >
          <RouteMap />
        </div>

        {/* Section divider */}
        <div
          className="section-divider"
          style={{ margin: '80px 40px' }}
          aria-hidden="true"
        />

        {/* Stats */}
        <StatsStrip />

        <div className="section-divider" aria-hidden="true" />

        {/* Features */}
        <FeatureCards />

        <div className="section-divider" aria-hidden="true" />

        {/* Popular routes */}
        <PopularRoutes />

        <div className="section-divider" aria-hidden="true" />

        {/* Flight results */}
        <FlightResults />

        <div className="section-divider" aria-hidden="true" />

        {/* How it works */}
        <HowItWorks />

        {/* Final CTA */}
        <section
          aria-label="Call to action"
          style={{
            padding: '80px 48px',
            textAlign: 'center',
            maxWidth: '1120px',
            margin: '0 auto',
          }}
        >
          <div className="reveal-item">
            <p
              style={{
                fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                color: 'var(--accent)',
                marginBottom: '16px',
              }}
            >
              Ready to Fly?
            </p>
            <h2
              style={{
                fontFamily: 'var(--font-syne, Syne, sans-serif)',
                fontSize: 'clamp(32px, 4vw, 52px)',
                fontWeight: 800,
                color: 'var(--txt-1)',
                marginBottom: '20px',
                letterSpacing: '-0.03em',
              }}
            >
              Your Next Adventure Awaits
            </h2>
            <p
              style={{
                fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                fontSize: '16px',
                color: 'var(--txt-2)',
                marginBottom: '36px',
                maxWidth: '420px',
                margin: '0 auto 36px',
                lineHeight: 1.75,
              }}
            >
              Join 2 million travellers who book smarter with Vyoma.
            </p>
            <a
              href="/flights/search"
              style={{
                fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                fontSize: '16px',
                fontWeight: 600,
                color: '#fff',
                textDecoration: 'none',
                padding: '16px 48px',
                borderRadius: '13px',
                background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
                boxShadow: '0 0 40px var(--accent-glow)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                transition:
                  'transform 0.3s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.3s',
              }}
              className="cta-final"
            >
              Start Booking ✈
            </a>
          </div>
        </section>
      </main>

      {/* India badge — dark mode only (CSS controls opacity) */}
      <IndiaBadge />

      <style jsx global>{`
        .cta-final:hover {
          transform: translateY(-3px) !important;
          box-shadow: 0 0 60px var(--accent-glow), 0 8px 30px rgba(0, 0, 0, 0.3) !important;
        }
      `}</style>
    </>
  );
}
