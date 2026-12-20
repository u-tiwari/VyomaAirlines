'use client';

import React, { useState, useEffect, useRef } from 'react';
import { getAirportSuggestions } from '@/lib/api/flights';

interface Airport {
  city: string;
  code: string;
  country: string;
  display: string;
  type: 'domestic' | 'international';
}

const AIRPORTS: Airport[] = [
  { city: 'Delhi', code: 'DEL', country: 'India', display: 'Delhi (DEL)', type: 'domestic' },
  { city: 'Mumbai', code: 'BOM', country: 'India', display: 'Mumbai (BOM)', type: 'domestic' },
  { city: 'Bangalore', code: 'BLR', country: 'India', display: 'Bangalore (BLR)', type: 'domestic' },
  { city: 'Hyderabad', code: 'HYD', country: 'India', display: 'Hyderabad (HYD)', type: 'domestic' },
  { city: 'Chennai', code: 'MAA', country: 'India', display: 'Chennai (MAA)', type: 'domestic' },
  { city: 'Kolkata', code: 'CCU', country: 'India', display: 'Kolkata (CCU)', type: 'domestic' },
  { city: 'Kochi', code: 'COK', country: 'India', display: 'Kochi (COK)', type: 'domestic' },
  { city: 'Goa', code: 'GOI', country: 'India', display: 'Goa (GOI)', type: 'domestic' },
  { city: 'Pune', code: 'PNQ', country: 'India', display: 'Pune (PNQ)', type: 'domestic' },
  { city: 'Ahmedabad', code: 'AMD', country: 'India', display: 'Ahmedabad (AMD)', type: 'domestic' },
  { city: 'Jaipur', code: 'JAI', country: 'India', display: 'Jaipur (JAI)', type: 'domestic' },
  { city: 'Lucknow', code: 'LKO', country: 'India', display: 'Lucknow (LKO)', type: 'domestic' },
  { city: 'Mangalore', code: 'IXE', country: 'India', display: 'Mangalore (IXE)', type: 'domestic' },
  { city: 'Varanasi', code: 'VNS', country: 'India', display: 'Varanasi (VNS)', type: 'domestic' },
  { city: 'Amritsar', code: 'ATQ', country: 'India', display: 'Amritsar (ATQ)', type: 'domestic' },
  { city: 'Patna', code: 'PAT', country: 'India', display: 'Patna (PAT)', type: 'domestic' },
  { city: 'Srinagar', code: 'SXR', country: 'India', display: 'Srinagar (SXR)', type: 'domestic' },
  { city: 'Guwahati', code: 'GAU', country: 'India', display: 'Guwahati (GAU)', type: 'domestic' },
  { city: 'Coimbatore', code: 'CJB', country: 'India', display: 'Coimbatore (CJB)', type: 'domestic' },
  { city: 'Nagpur', code: 'NAG', country: 'India', display: 'Nagpur (NAG)', type: 'domestic' },
  { city: 'Indore', code: 'IDR', country: 'India', display: 'Indore (IDR)', type: 'domestic' },
  { city: 'Dehradun', code: 'DED', country: 'India', display: 'Dehradun (DED)', type: 'domestic' },
  { city: 'Udaipur', code: 'UDR', country: 'India', display: 'Udaipur (UDR)', type: 'domestic' },
  { city: 'Jodhpur', code: 'JDH', country: 'India', display: 'Jodhpur (JDH)', type: 'domestic' },
  { city: 'Port Blair', code: 'IXZ', country: 'India', display: 'Port Blair (IXZ)', type: 'domestic' },
  { city: 'Dubai', code: 'DXB', country: 'UAE', display: 'Dubai (DXB)', type: 'international' },
  { city: 'Singapore', code: 'SIN', country: 'Singapore', display: 'Singapore (SIN)', type: 'international' },
  { city: 'London', code: 'LHR', country: 'United Kingdom', display: 'London (LHR)', type: 'international' },
  { city: 'Frankfurt', code: 'FRA', country: 'Germany', display: 'Frankfurt (FRA)', type: 'international' },
  { city: 'Doha', code: 'DOH', country: 'Qatar', display: 'Doha (DOH)', type: 'international' },
  { city: 'New York', code: 'JFK', country: 'USA', display: 'New York (JFK)', type: 'international' },
];

interface AirportAutocompleteProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  placeholder?: string;
  name: string;
}

export default function AirportAutocomplete({
  label, value, onChange, onBlur, error, placeholder, name,
}: AirportAutocompleteProps) {
  const [results, setResults] = useState<Airport[]>([]);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<NodeJS.Timeout | null>(null);

  // Only search when user types
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (value.length < 1) { setResults([]); setOpen(false); return; }

    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const api = await getAirportSuggestions(value);
        if (api && api.length > 0) {
          const mapped = api.map((r: string) =>
            AIRPORTS.find(a => a.display === r || r.includes(a.code)) ||
            ({ city: r, code: '', country: '', display: r, type: 'domestic' } as Airport)
          );
          setResults(mapped);
        } else {
          setResults(AIRPORTS.filter(a =>
            a.city.toLowerCase().startsWith(value.toLowerCase()) ||
            a.code.toLowerCase().startsWith(value.toLowerCase()) ||
            a.city.toLowerCase().includes(value.toLowerCase())
          ).slice(0, 8));
        }
        setOpen(true);
      } catch {
        setResults(AIRPORTS.filter(a =>
          a.city.toLowerCase().includes(value.toLowerCase()) ||
          a.code.toLowerCase().includes(value.toLowerCase())
        ).slice(0, 8));
        setOpen(true);
      } finally { setLoading(false); }
    }, 220);

    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [value]);

  // Close on outside click
  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false); setFocused(false);
      }
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  const select = (a: Airport) => {
    onChange(a.display);
    setOpen(false);
    setFocused(false);
    inputRef.current?.blur();
  };

  return (
    <div ref={wrapperRef} style={{ position: 'relative', width: '100%' }}>
      {label && (
        <label
          htmlFor={name}
          style={{
            display: 'block',
            fontSize: '10px',
            fontWeight: 700,
            letterSpacing: '0.13em',
            textTransform: 'uppercase',
            color: focused ? 'var(--accent)' : 'var(--txt-2)',
            marginBottom: '6px',
            transition: 'color 0.2s',
            fontFamily: 'var(--font-dm-sans)',
          }}
        >
          {label}
        </label>
      )}

      <div style={{ position: 'relative' }}>
        {/* Left icon */}
        <span style={{
          position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
          pointerEvents: 'none', zIndex: 2, color: focused ? 'var(--accent)' : 'var(--txt-2)',
          transition: 'color 0.2s', lineHeight: 0,
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
          </svg>
        </span>

        <input
          ref={inputRef}
          id={name}
          name={name}
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => { setFocused(true); if (value.length >= 1) setOpen(results.length > 0); }}
          onBlur={() => setTimeout(() => { setFocused(false); onBlur?.(); }, 150)}
          placeholder={placeholder || 'City or code'}
          autoComplete="off"
          style={{
            width: '100%',
            padding: '11px 36px 11px 34px',
            background: 'var(--input-bg)',
            border: `1.5px solid ${error ? '#ef4444' : focused ? 'var(--border-active)' : 'var(--border)'}`,
            borderRadius: '10px',
            color: 'var(--txt-1)',
            fontSize: '14px',
            fontWeight: 500,
            fontFamily: 'var(--font-dm-sans)',
            outline: 'none',
            transition: 'border-color 0.2s, box-shadow 0.2s',
            boxShadow: focused ? '0 0 0 3px var(--accent-soft)' : 'none',
          }}
        />

        {/* Loading */}
        {loading && (
          <span style={{
            position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
            lineHeight: 0,
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83">
                <animateTransform attributeName="transform" type="rotate" values="0 12 12;360 12 12" dur="0.6s" repeatCount="indefinite"/>
              </path>
            </svg>
          </span>
        )}
      </div>

      {error && (
        <p style={{ marginTop: 4, fontSize: 11, color: '#ef4444', fontFamily: 'var(--font-dm-sans)' }}>
          {error}
        </p>
      )}

      {/* Dropdown — uses CSS variables so it adapts to dark/light */}
      {open && results.length > 0 && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 6px)',
          left: 0,
          right: 0,
          zIndex: 9999,
          borderRadius: 12,
          overflow: 'hidden',
          background: 'var(--bg-2)',
          border: '1px solid var(--border)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.08)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        }}>
          <ul
            role="listbox"
            style={{ margin: 0, padding: '4px', listStyle: 'none', maxHeight: 260, overflowY: 'auto' }}
          >
            {results.map((a, i) => (
              <li
                key={i}
                role="option"
                aria-selected={false}
                onMouseDown={() => select(a)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 10px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  transition: 'background 0.12s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                {/* Code pill */}
                <span style={{
                  padding: '2px 7px',
                  borderRadius: 6,
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  fontFamily: 'var(--font-dm-mono)',
                  background: a.type === 'international' ? 'rgba(34,197,94,0.1)' : 'var(--accent-soft)',
                  color: a.type === 'international' ? '#22c55e' : 'var(--accent)',
                  border: `1px solid ${a.type === 'international' ? 'rgba(34,197,94,0.25)' : 'var(--border-active)'}`,
                  flexShrink: 0,
                  minWidth: 34,
                  textAlign: 'center' as const,
                }}>
                  {a.code || '—'}
                </span>

                {/* City + subtitle */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 13, fontWeight: 600, color: 'var(--txt-1)',
                    fontFamily: 'var(--font-dm-sans)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {a.city}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--txt-2)', fontFamily: 'var(--font-dm-sans)' }}>
                    {a.country}
                  </div>
                </div>

                {/* Type badge */}
                {a.type === 'international' && (
                  <span style={{
                    fontSize: 9, fontWeight: 700, letterSpacing: '0.08em',
                    color: '#22c55e',
                    background: 'rgba(34,197,94,0.08)',
                    border: '1px solid rgba(34,197,94,0.2)',
                    borderRadius: 4,
                    padding: '1px 5px',
                    fontFamily: 'var(--font-dm-sans)',
                    flexShrink: 0,
                  }}>
                    INTL
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
