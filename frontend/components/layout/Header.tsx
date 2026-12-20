'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useTheme } from '@/lib/contexts/ThemeContext';
import { useAuth } from '@/lib/hooks/useAuth';
import ThemeToggle from '@/components/home/ThemeToggle';
import MoodToast from '@/components/home/MoodToast';

const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/flights/search', label: 'Book Flights' },
  { href: '/profile/bookings', label: 'My Bookings' },
  { href: '#about', label: 'About' },
];

function VyomaLogo() {
  const { theme } = useTheme();

  return (
    <Link
      href="/"
      aria-label="Vyoma Home"
      style={{
        display: 'flex',
        alignItems: 'center',
        textDecoration: 'none',
        flexShrink: 0,
      }}
    >
      <img
        src={theme === 'dark' ? '/vyoma-logo-night.svg' : '/vyoma-logo-day.svg'}
        alt="Vyoma"
        height={42}
        style={{
          height: '42px',
          width: 'auto',
          display: 'block',
          transition: 'opacity 0.3s',
          borderRadius: '8px',
        }}
      />
    </Link>
  );
}

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const { user, logout, isAuthenticated } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileOpen) setMobileOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  return (
    <>
      <MoodToast />
      <header
        suppressHydrationWarning
        className={`vyoma-nav${scrolled ? ' scrolled' : ''}`}
        role="banner"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          height: '62px',
          borderBottom: '1px solid var(--sep)',
          animation: 'navSlideDown 0.6s var(--ease-out) both',
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            padding: '0 24px',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <VyomaLogo />

          {/* Desktop nav */}
          <nav
            role="navigation"
            aria-label="Main navigation"
            style={{ display: 'flex', alignItems: 'center', gap: '36px' }}
            className="hide-mobile"
          >
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                style={{
                  fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                  fontSize: '11.5px',
                  fontWeight: 500,
                  letterSpacing: '0.09em',
                  textTransform: 'uppercase',
                  color: 'var(--txt-2)',
                  textDecoration: 'none',
                  position: 'relative',
                  transition: 'color 0.2s',
                  paddingBottom: '2px',
                }}
                className="nav-link"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Right side actions */}
          <div
            style={{ display: 'flex', alignItems: 'center', gap: '12px' }}
            className="hide-mobile"
          >
            <ThemeToggle />
            {isAuthenticated && user ? (
              <>
                <Link
                  href="/profile/bookings"
                  style={{
                    fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                    fontSize: '13px',
                    fontWeight: 500,
                    color: 'var(--txt-2)',
                    textDecoration: 'none',
                    padding: '8px 16px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: 'transparent',
                    transition: 'color 0.2s',
                  }}
                >
                  My Bookings
                </Link>
                <button
                  onClick={() => logout()}
                  style={{
                    fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#fff',
                    padding: '8px 18px',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
                    boxShadow: '0 0 16px var(--accent-glow)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'all 0.25s',
                  }}
                >
                  <span style={{ width: '22px', height: '22px', borderRadius: '50%', background: 'rgba(255,255,255,0.25)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 700 }}>
                    {user.fullName.charAt(0).toUpperCase()}
                  </span>
                  {user.fullName.split(' ')[0]}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  style={{
                    fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                    fontSize: '13px',
                    fontWeight: 500,
                    color: 'var(--txt-2)',
                    textDecoration: 'none',
                    padding: '8px 16px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: 'transparent',
                    transition: 'color 0.2s, border-color 0.2s',
                  }}
                >
                  Log In
                </Link>
                <Link
                  href="/auth/register"
                  style={{
                    fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#fff',
                    textDecoration: 'none',
                    padding: '8px 18px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
                    boxShadow: '0 0 20px var(--accent-glow)',
                    transition: 'transform 0.25s var(--ease-spring), box-shadow 0.25s',
                  }}
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            className="show-mobile-only"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--txt-1)',
              padding: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
              {mobileOpen ? (
                <path d="M4 4L18 18M18 4L4 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              ) : (
                <>
                  <path d="M3 6h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <path d="M3 11h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <path d="M3 16h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </>
              )}
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div
            ref={menuRef}
            id="mobile-nav"
            role="menu"
            aria-label="Mobile navigation"
            style={{
              background: 'var(--nav-bg)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              borderTop: '1px solid var(--sep)',
              padding: '16px 24px 24px',
              animation: 'slideInDown 0.25s ease both',
            }}
          >
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                role="menuitem"
                onClick={() => setMobileOpen(false)}
                style={{
                  display: 'block',
                  fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                  fontSize: '14px',
                  fontWeight: 500,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: 'var(--txt-2)',
                  textDecoration: 'none',
                  padding: '12px 0',
                  borderBottom: '1px solid var(--sep)',
                }}
              >
                {link.label}
              </Link>
            ))}
            <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <ThemeToggle />
              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <Link
                  href="/auth/login"
                  onClick={() => setMobileOpen(false)}
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                    fontSize: '14px',
                    fontWeight: 500,
                    color: 'var(--txt-1)',
                    textDecoration: 'none',
                    padding: '12px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                  }}
                >
                  Log In
                </Link>
                <Link
                  href="/auth/register"
                  onClick={() => setMobileOpen(false)}
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                    fontSize: '14px',
                    fontWeight: 600,
                    color: '#fff',
                    textDecoration: 'none',
                    padding: '12px',
                    borderRadius: '10px',
                    background: 'var(--accent)',
                  }}
                >
                  Sign Up
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Nav link hover styles */}
      <style jsx global>{`
        .nav-link:hover {
          color: var(--txt-1) !important;
        }
        .nav-link::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          width: 100%;
          height: 1px;
          background: var(--accent);
          transform: scaleX(0);
          transform-origin: left;
          transition: transform 0.25s var(--ease-out);
        }
        .nav-link:hover::after {
          transform: scaleX(1);
        }
      `}</style>
    </>
  );
}
