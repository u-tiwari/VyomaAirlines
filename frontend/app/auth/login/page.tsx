'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/lib/hooks/useAuth';
import { LoginData } from '@/lib/api/auth';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { success, error: showError } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginData>();

  const onSubmit = async (data: LoginData) => {
    setIsSubmitting(true);
    try {
      await login(data.email, data.password);
      success('Welcome back! Redirecting...');
      const redirectPath = sessionStorage.getItem('redirectAfterLogin');
      if (redirectPath) {
        sessionStorage.removeItem('redirectAfterLogin');
        router.push(redirectPath);
      } else {
        router.push('/');
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || err.response?.data?.message || 'Login failed. Please check your credentials.';
      showError(errorMessage);
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '74px 24px 24px',
      position: 'relative',
      zIndex: 1,
    }}>
      {/* Background atmosphere */}
      <div className="dot-grid" aria-hidden="true" />
      <div className="orb orb-1" aria-hidden="true" />

      <div style={{ width: '100%', maxWidth: '440px', position: 'relative', zIndex: 1 }}>
        {/* Logo */}
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', justifyContent: 'center', marginBottom: '32px', textDecoration: 'none' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '9px', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 18px var(--accent-glow)' }}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M2 13 L9 4 L16 13" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M5.5 13 L9 8 L12.5 13" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={{ fontFamily: 'var(--font-syne, Syne, sans-serif)', fontSize: '22px', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--txt-1)' }}>
            <span style={{ color: 'var(--accent)' }}>V</span>yoma
          </span>
        </Link>

        {/* Card */}
        <div style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: '20px',
          padding: '36px 32px',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          boxShadow: 'var(--card-shadow)',
        }}>
          <div style={{ marginBottom: '28px' }}>
            <h1 style={{ fontFamily: 'var(--font-syne, Syne, sans-serif)', fontSize: '26px', fontWeight: 800, color: 'var(--txt-1)', marginBottom: '8px', letterSpacing: '-0.02em' }}>
              Welcome Back
            </h1>
            <p style={{ fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)', fontSize: '14px', color: 'var(--txt-2)', lineHeight: 1.6 }}>
              Sign in to your Vyoma account to continue
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Email */}
            <VyomaInput
              id="login-email"
              label="Email Address"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email', { required: 'Email is required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email' } })}
            />

            {/* Password */}
            <div style={{ position: 'relative' }}>
              <VyomaInput
                id="login-password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                autoComplete="current-password"
                error={errors.password?.message}
                {...register('password', { required: 'Password is required' })}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{ position: 'absolute', right: '14px', top: '38px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--txt-2)', padding: '4px' }}
              >
                {showPassword ? '🙈' : '👁'}
              </button>
            </div>

            {/* Forgot */}
            <div style={{ textAlign: 'right', marginTop: '-8px' }}>
              <Link href="/auth/reset-password" style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '13px', color: 'var(--accent)', textDecoration: 'none' }}>
                Forgot password?
              </Link>
            </div>

            {/* Submit */}
            <VyomaButton type="submit" isLoading={isSubmitting}>
              Sign In
            </VyomaButton>
          </form>

          <div style={{ textAlign: 'center', marginTop: '20px', fontFamily: 'var(--font-dm-sans)', fontSize: '13px', color: 'var(--txt-2)' }}>
            Don't have an account?{' '}
            <Link href="/auth/register" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              Create account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Shared styled primitives ──────────────────────────────────

export const VyomaInput = React.forwardRef<HTMLInputElement, any>(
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

export function VyomaButton({ children, isLoading, type = 'button', onClick, variant = 'primary', disabled }: any) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isLoading || disabled}
      style={{
        width: '100%',
        padding: '14px',
        borderRadius: '12px',
        border: 'none',
        background: variant === 'primary'
          ? 'linear-gradient(135deg, var(--accent), var(--accent-2))'
          : 'var(--surface)',
        borderWidth: variant === 'secondary' ? 1 : 0,
        borderStyle: 'solid',
        borderColor: 'var(--border)',
        fontFamily: 'var(--font-dm-sans)',
        fontSize: '15px',
        fontWeight: 600,
        color: variant === 'primary' ? '#fff' : 'var(--txt-1)',
        cursor: isLoading || disabled ? 'not-allowed' : 'pointer',
        opacity: isLoading || disabled ? 0.7 : 1,
        boxShadow: variant === 'primary' ? '0 0 24px var(--accent-glow)' : 'none',
        transition: 'transform 0.25s var(--ease-spring), box-shadow 0.25s, opacity 0.25s',
      }}
      className="vyoma-btn"
    >
      {isLoading ? '⟳ Please wait...' : children}
      <style jsx global>{`
        .vyoma-btn:hover:not(:disabled) { transform: translateY(-2px) !important; }
      `}</style>
    </button>
  );
}
