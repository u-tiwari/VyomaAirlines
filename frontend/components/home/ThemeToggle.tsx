'use client';

import { useTheme } from '@/lib/contexts/ThemeContext';

interface ThemeToggleProps {
    onToggle?: () => void;
}

const MoonIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="none">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
  </svg>
);

const SunIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <circle cx="12" cy="12" r="5"/>
    <line x1="12" y1="1" x2="12" y2="3"/>
    <line x1="12" y1="21" x2="12" y2="23"/>
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
    <line x1="1" y1="12" x2="3" y2="12"/>
    <line x1="21" y1="12" x2="23" y2="12"/>
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
  </svg>
);

export default function ThemeToggle({ onToggle }: ThemeToggleProps) {
    const { theme, toggleTheme } = useTheme();

    const handleToggle = (newTheme: 'dark' | 'light') => {
        if (theme !== newTheme) {
            toggleTheme();
            onToggle?.();
        }
    };

    return (
        <div
            style={{
                display: 'flex',
                alignItems: 'center',
                gap: '2px',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: '100px',
                padding: '3px',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
            }}
            role="group"
            aria-label="Theme selector"
        >
            <button
                onClick={() => handleToggle('dark')}
                aria-pressed={theme === 'dark'}
                aria-label="Switch to Night mode"
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '5px 12px',
                    borderRadius: '100px',
                    border: 'none',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                    fontSize: '12px',
                    fontWeight: 500,
                    letterSpacing: '0.02em',
                    transition: 'all 0.2s ease',
                    background: theme === 'dark' ? 'var(--accent)' : 'transparent',
                    color: theme === 'dark' ? '#fff' : 'var(--txt-2)',
                    boxShadow: theme === 'dark' ? '0 0 12px var(--accent-glow)' : 'none',
                }}
            >
                <MoonIcon />
                Night
            </button>
            <button
                onClick={() => handleToggle('light')}
                aria-pressed={theme === 'light'}
                aria-label="Switch to Day mode"
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '5px 12px',
                    borderRadius: '100px',
                    border: 'none',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                    fontSize: '12px',
                    fontWeight: 500,
                    letterSpacing: '0.02em',
                    transition: 'all 0.2s ease',
                    background: theme === 'light' ? 'var(--accent)' : 'transparent',
                    color: theme === 'light' ? '#fff' : 'var(--txt-2)',
                    boxShadow: theme === 'light' ? '0 0 12px var(--accent-glow)' : 'none',
                }}
            >
                <SunIcon />
                Day
            </button>
        </div>
    );
}
