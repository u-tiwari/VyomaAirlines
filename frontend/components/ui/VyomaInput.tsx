'use client';

import React, { useState } from 'react';

interface VyomaInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    id: string;
    label: string;
    error?: string;
}

export const VyomaInput = React.forwardRef<HTMLInputElement, VyomaInputProps>(
    ({ id, label, error, onFocus, onBlur, ...props }, ref) => {
        const [focused, setFocused] = useState(false);
        return (
            <div>
                <label htmlFor={id} style={{ display: 'block', fontFamily: 'var(--font-dm-sans)', fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--txt-2)', marginBottom: '7px' }}>
                    {label}
                </label>
                <input
                    id={id}
                    ref={ref}
                    onFocus={(e) => { setFocused(true); onFocus?.(e); }}
                    onBlur={(e) => { setFocused(false); onBlur?.(e); }}
                    style={{
                        width: '100%',
                        padding: '13px 16px',
                        background: focused ? 'var(--accent-soft)' : 'var(--input-bg)',
                        border: error ? '1px solid rgba(239,68,68,0.6)' : focused ? '1px solid var(--border-active)' : '1px solid var(--border)',
                        borderRadius: '11px',
                        fontFamily: 'var(--font-dm-sans)',
                        fontSize: '15px',
                        color: 'var(--txt-1)',
                        outline: 'none',
                        transition: 'all 0.25s',
                        boxShadow: focused ? '0 0 0 3px var(--accent-soft)' : 'none',
                    }}
                    {...props}
                />
                {error && (
                    <p style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '12px', color: '#ef4444', marginTop: '5px' }}>
                        {error}
                    </p>
                )}
            </div>
        );
    }
);

VyomaInput.displayName = 'VyomaInput';
