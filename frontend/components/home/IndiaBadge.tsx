'use client';

import { useEffect, useState } from 'react';
import { useTheme } from '@/lib/contexts/ThemeContext';

// Ashoka Chakra SVG — 24 spokes, navy #000080
function AshokaChakaraSVG({ size = 28 }: { size?: number }) {
    const spokes = Array.from({ length: 24 }, (_, i) => i * 15);
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 28 28"
            aria-hidden="true"
            focusable="false"
        >
            <circle
                cx="14"
                cy="14"
                r="12"
                fill="none"
                stroke="#000080"
                strokeWidth="1.5"
                opacity="0.9"
            />
            {spokes.map((angle) => (
                <line
                    key={angle}
                    x1="14"
                    y1="14"
                    x2="14"
                    y2="3"
                    stroke="#000080"
                    strokeWidth="0.8"
                    opacity="0.9"
                    transform={`rotate(${angle}, 14, 14)`}
                />
            ))}
            <circle cx="14" cy="14" r="2" fill="#000080" opacity="0.9" />
        </svg>
    );
}

export default function IndiaBadge() {
    const [hovered, setHovered] = useState(false);
    const [mounted, setMounted] = useState(false);
    const { theme } = useTheme();
    const isLight = theme === 'light';

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    return (
        <div
            className="india-badge"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            role="complementary"
            aria-label="Proudly Made in India"
            style={{
                position: 'fixed',
                bottom: '28px',
                right: '28px',
                zIndex: 50,
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                background: isLight ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.04)',
                backdropFilter: 'blur(20px) saturate(180%)',
                WebkitBackdropFilter: 'blur(20px) saturate(180%)',
                border: hovered
                    ? '1px solid rgba(255,153,51,0.5)'
                    : isLight ? '1px solid rgba(0,0,0,0.08)' : '1px solid rgba(255,255,255,0.08)',
                borderRadius: '14px',
                padding: '12px 16px',
                boxShadow: isLight
                    ? '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.5)'
                    : '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.06)',
                transform: hovered ? 'scale(1.02)' : 'scale(1)',
                transition: 'transform 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94), border-color 0.25s',
                animation: 'slideInRight 0.6s 1.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
                cursor: 'default',
            }}
        >
            {/* Ashoka Chakra */}
            <div
                style={{
                    animation: `chakraRotate ${hovered ? '3s' : '12s'} linear infinite`,
                    transition: 'animation-duration 0.5s',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <AshokaChakaraSVG size={28} />
            </div>

            {/* Vertical Tricolour Line */}
            <div
                aria-hidden="true"
                style={{
                    width: '3px',
                    height: '28px',
                    display: 'flex',
                    flexDirection: 'column',
                    flexShrink: 0,
                    borderRadius: 0,
                    overflow: 'hidden',
                }}
            >
                <div style={{ flex: 1, background: '#FF9933' }} />
                <div style={{ flex: 1, background: isLight ? '#FFFFFF' : 'rgba(255,255,255,0.8)' }} />
                <div style={{ flex: 1, background: '#138808' }} />
            </div>

            {/* Text */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span
                    style={{
                        fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                        fontSize: '11px',
                        fontWeight: 500,
                        color: isLight ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.7)',
                        letterSpacing: '0.02em',
                        whiteSpace: 'nowrap',
                    }}
                >
                    Proudly Made in India
                </span>
                <span
                    style={{
                        fontFamily: 'var(--font-devanagari, Noto Sans Devanagari, sans-serif)',
                        fontSize: '13px',
                        color: isLight ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.4)',
                        lineHeight: 1,
                    }}
                    aria-label="Vyoma"
                >
                    व्योम
                </span>
            </div>
        </div>
    );
}
