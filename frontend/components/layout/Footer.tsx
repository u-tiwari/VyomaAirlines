'use client';

import Link from 'next/link';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  const navSections = [
    {
      title: 'Explore',
      links: [
        { label: 'Book Flights', href: '/flights/search' },
        { label: 'Popular Routes', href: '#routes' },
        { label: 'Travel Deals', href: '#deals' },
        { label: 'My Bookings', href: '/profile/bookings' },
      ],
    },
    {
      title: 'Support',
      links: [
        { label: 'Help Center', href: '#help' },
        { label: 'Contact Us', href: '#contact' },
        { label: 'Refund Policy', href: '#refund' },
        { label: 'FAQs', href: '#faq' },
      ],
    },
    {
      title: 'Company',
      links: [
        { label: 'About Vyoma', href: '#about' },
        { label: 'Careers', href: '#careers' },
        { label: 'Privacy Policy', href: '#privacy' },
        { label: 'Terms of Service', href: '#terms' },
      ],
    },
  ];

  return (
    <footer
      role="contentinfo"
      style={{
        background: 'var(--footer-bg)',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        padding: '48px',
        transition: 'background 0.7s',
      }}
    >
      <div
        style={{
          maxWidth: '1120px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: '1.4fr repeat(3, 1fr)',
          gap: '48px',
        }}
      >
        {/* Brand */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <div
              aria-hidden="true"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                background: 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path d="M2 13 L9 4 L16 13" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M5.5 13 L9 8 L12.5 13" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span
              style={{
                fontFamily: 'var(--font-syne, Syne, sans-serif)',
                fontSize: '20px',
                fontWeight: 800,
                color: '#fff',
                letterSpacing: '-0.02em',
              }}
            >
              <span style={{ color: 'var(--accent)' }}>V</span>yoma
            </span>
          </div>
          <div
            style={{
              fontFamily: 'var(--font-devanagari, Noto Sans Devanagari, sans-serif)',
              fontSize: '12px',
              color: 'rgba(255,255,255,0.3)',
              marginBottom: '10px',
            }}
            aria-label="Vyoma in Sanskrit"
          >
            व्योम
          </div>
          <p
            style={{
              fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
              fontSize: '12px',
              color: 'rgba(255,255,255,0.3)',
              lineHeight: 1.7,
              maxWidth: '240px',
            }}
          >
            Crafted in India. Built for the World.
          </p>
        </div>

        {/* Nav sections */}
        {navSections.map((section) => (
          <nav key={section.title} aria-label={`${section.title} links`}>
            <h3
              style={{
                fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: 'rgba(255,255,255,0.35)',
                marginBottom: '16px',
              }}
            >
              {section.title}
            </h3>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {section.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    style={{
                      fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                      fontSize: '13px',
                      color: 'rgba(255,255,255,0.4)',
                      textDecoration: 'none',
                      transition: 'color 0.2s',
                    }}
                    className="footer-link"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      {/* Bottom bar */}
      <div
        style={{
          maxWidth: '1120px',
          margin: '40px auto 0',
          paddingTop: '24px',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <p
          style={{
            fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
            fontSize: '12px',
            color: 'rgba(255,255,255,0.2)',
          }}
        >
          © {currentYear} Vyoma Aviation Pvt. Ltd. All rights reserved.
        </p>
        <p
          style={{
            fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
            fontSize: '12px',
            color: 'rgba(255,255,255,0.2)',
          }}
        >
          Made with ♥ in India
        </p>
      </div>

      <style jsx global>{`
        .footer-link:hover { color: rgba(255,255,255,0.85) !important; }
      `}</style>
    </footer>
  );
}
