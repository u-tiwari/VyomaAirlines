'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from '@/lib/contexts/ThemeContext';

export default function MoodToast() {
    const { theme } = useTheme();
    const prevThemeRef = useRef(theme);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const toastRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (theme === prevThemeRef.current) return;
        prevThemeRef.current = theme;

        const el = toastRef.current;
        if (!el) return;

        if (timerRef.current) clearTimeout(timerRef.current);

        el.style.opacity = '1';
        el.style.transform = 'translateX(-50%) translateY(0)';

        timerRef.current = setTimeout(() => {
            if (toastRef.current) {
                toastRef.current.style.opacity = '0';
                toastRef.current.style.transform = 'translateX(-50%) translateY(8px)';
            }
        }, 2800);

        return () => { if (timerRef.current) clearTimeout(timerRef.current); };
    }, [theme]);

    const isDark = theme === 'dark';

    return (
        <div
            ref={toastRef}
            aria-live="polite"
            aria-atomic="true"
            style={{
                position: 'fixed',
                bottom: '28px',
                left: '50%',
                transform: 'translateX(-50%) translateY(8px)',
                zIndex: 9999,
                // Solid enough to be readable in both modes
                background: isDark
                    ? 'rgba(10, 16, 36, 0.95)'
                    : 'rgba(255, 252, 240, 0.97)',
                backdropFilter: 'blur(20px) saturate(180%)',
                WebkitBackdropFilter: 'blur(20px) saturate(180%)',
                border: isDark
                    ? '1px solid rgba(100,160,255,0.25)'
                    : '1px solid rgba(180,120,40,0.22)',
                borderRadius: '100px',
                padding: '10px 20px',
                fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                fontSize: '12.5px',
                fontWeight: 500,
                // Strong readable color in both modes
                color: isDark ? 'rgba(210,225,255,0.95)' : 'rgba(30,18,4,0.9)',
                whiteSpace: 'nowrap',
                boxShadow: isDark
                    ? '0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px rgba(100,160,255,0.08)'
                    : '0 8px 32px rgba(120,80,20,0.18), 0 0 0 1px rgba(180,120,40,0.08)',
                opacity: 0,
                transition: 'opacity 0.35s ease, transform 0.35s ease',
                pointerEvents: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
            }}
        >
            {/* Icon — Moon or Sun SVG, no emoji */}
            {isDark ? (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="rgba(130,170,255,0.9)" stroke="none">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                </svg>
            ) : (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(200,120,20,0.9)" strokeWidth="2.5" strokeLinecap="round">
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
            )}
            {isDark ? 'Midnight Sovereignty — Deep Space Mode' : 'Golden Dawn — Indian Morning Mode'}
        </div>
    );
}
