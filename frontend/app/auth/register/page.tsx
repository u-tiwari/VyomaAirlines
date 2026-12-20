'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { useToast } from '@/components/ui/Toast';
import { RegisterData, register as registerApi } from '@/lib/api/auth';
import { VyomaButton } from '@/app/auth/login/page';
import { VyomaInput } from '@/components/ui/VyomaInput';

type PasswordStrength = 'weak' | 'medium' | 'strong';

interface FormData extends RegisterData {
  confirmPassword: string;
}

function getStrength(pwd: string): PasswordStrength {
  if (!pwd) return 'weak';
  let score = 0;
  if (pwd.length >= 8) score++;
  if (pwd.length >= 12) score++;
  if (/[a-z]/.test(pwd)) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/\d/.test(pwd)) score++;
  if (/[@$!%*?&]/.test(pwd)) score++;
  if (score <= 3) return 'weak';
  if (score <= 5) return 'medium';
  return 'strong';
}

export default function RegisterPage() {
  const router = useRouter();
  const { success, error: showError } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormData>();
  const password = watch('password');
  const strength = password ? getStrength(password) : null;

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      const { confirmPassword, ...registerData } = data;
      await registerApi(registerData);
      success('Account created! Redirecting to sign in...');
      setTimeout(() => router.push('/auth/login'), 1500);
    } catch (err: any) {
      showError(err.response?.data?.error || 'Registration failed. Please try again.');
      setIsSubmitting(false);
    }
  };

  const strengthColor = strength === 'strong' ? '#22c55e' : strength === 'medium' ? '#f59e0b' : '#ef4444';
  const strengthWidth = strength === 'strong' ? '100%' : strength === 'medium' ? '67%' : '33%';

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'center',
      padding: '90px 24px 40px',
      position: 'relative',
      zIndex: 1,
    }}>
      <div className="dot-grid" aria-hidden="true" />
      <div className="orb orb-1" aria-hidden="true" />

      <div style={{ width: '100%', maxWidth: '480px', position: 'relative', zIndex: 1 }}>
        {/* Logo */}
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', justifyContent: 'center', marginBottom: '28px', textDecoration: 'none' }}>
          <div style={{ width: '30px', height: '30px', borderRadius: '9px', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 14px var(--accent-glow)' }}>
            <svg width="17" height="17" viewBox="0 0 18 18" fill="none">
              <path d="M2 13 L9 4 L16 13" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M5.5 13 L9 8 L12.5 13" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={{ fontFamily: 'var(--font-syne)', fontSize: '20px', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--txt-1)' }}>
            <span style={{ color: 'var(--accent)' }}>V</span>yoma
          </span>
        </Link>

        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '20px', padding: '32px 28px', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', boxShadow: 'var(--card-shadow)' }}>
          <div style={{ marginBottom: '24px' }}>
            <h1 style={{ fontFamily: 'var(--font-syne)', fontSize: '24px', fontWeight: 800, color: 'var(--txt-1)', marginBottom: '6px', letterSpacing: '-0.02em' }}>
              Create Account
            </h1>
            <p style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '14px', color: 'var(--txt-2)' }}>
              Join Vyoma and start booking your flights
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <VyomaInput id="reg-name" label="Full Name" type="text" placeholder="Riya Sharma" autoComplete="name"
              error={errors.fullName?.message}
              {...register('fullName', { required: 'Full name is required', minLength: { value: 2, message: 'At least 2 characters' } })} />

            <VyomaInput id="reg-email" label="Email Address" type="email" placeholder="riya@example.com" autoComplete="email"
              error={errors.email?.message}
              {...register('email', { required: 'Email is required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email' } })} />

            <VyomaInput id="reg-phone" label="Phone Number" type="tel" placeholder="+91 98765 43210" autoComplete="tel"
              error={errors.phone?.message}
              {...register('phone', { required: 'Phone is required', pattern: { value: /^\+?[1-9]\d{5,14}$/, message: 'Invalid phone (use international format)' } })} />

            {/* Password with strength */}
            <div>
              <div style={{ position: 'relative' }}>
                <VyomaInput id="reg-password" label="Password" type={showPassword ? 'text' : 'password'} placeholder="Min 8 chars, uppercase, number, symbol"
                  error={errors.password?.message}
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 8, message: 'Min 8 characters' },
                    pattern: { value: /(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/, message: 'Must have uppercase, lowercase, number, symbol' }
                  })} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle password visibility"
                  style={{ position: 'absolute', right: '14px', top: '38px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--txt-2)', padding: '4px' }}>
                  {showPassword ? '🙈' : '👁'}
                </button>
              </div>
              {strength && (
                <div style={{ marginTop: '8px' }}>
                  <div style={{ height: '3px', background: 'var(--surface)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: strengthWidth, background: strengthColor, transition: 'width 0.3s, background 0.3s', borderRadius: '4px' }} />
                  </div>
                  <p style={{ fontFamily: 'var(--font-dm-sans)', fontSize: '11px', color: strengthColor, marginTop: '4px' }}>
                    Password strength: {strength}
                  </p>
                </div>
              )}
            </div>

            <div style={{ position: 'relative' }}>
              <VyomaInput id="reg-confirm" label="Confirm Password" type={showConfirm ? 'text' : 'password'} placeholder="Repeat your password"
                error={errors.confirmPassword?.message}
                {...register('confirmPassword', { required: 'Please confirm your password', validate: (v) => v === password || 'Passwords do not match' })} />
              <button type="button" onClick={() => setShowConfirm(!showConfirm)} aria-label="Toggle confirm visibility"
                style={{ position: 'absolute', right: '14px', top: '38px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--txt-2)', padding: '4px' }}>
                {showConfirm ? '🙈' : '👁'}
              </button>
            </div>

            <VyomaButton type="submit" isLoading={isSubmitting}>
              Create Account
            </VyomaButton>
          </form>

          <div style={{ textAlign: 'center', marginTop: '18px', fontFamily: 'var(--font-dm-sans)', fontSize: '13px', color: 'var(--txt-2)' }}>
            Already have an account?{' '}
            <Link href="/auth/login" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
