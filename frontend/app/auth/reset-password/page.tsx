'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { requestPasswordReset, resetPassword } from '@/lib/api/auth';

type PasswordStrength = 'weak' | 'medium' | 'strong';

interface RequestResetFormData {
  email: string;
}

interface ResetFormData {
  newPassword: string;
  confirmPassword: string;
}

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { success, error: showError } = useToast();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [passwordStrength, setPasswordStrength] = useState<PasswordStrength | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Check for token in URL on mount
  useEffect(() => {
    const token = searchParams.get('token');
    if (token) {
      setResetToken(token);
    }
  }, [searchParams]);

  const requestResetForm = useForm<RequestResetFormData>();
  const resetPasswordForm = useForm<ResetFormData>();

  const newPassword = resetPasswordForm.watch('newPassword');

  // Calculate password strength
  const calculatePasswordStrength = (pwd: string): PasswordStrength => {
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
  };

  // Update password strength when password changes
  useEffect(() => {
    if (newPassword) {
      setPasswordStrength(calculatePasswordStrength(newPassword));
    } else {
      setPasswordStrength(null);
    }
  }, [newPassword]);

  // Validation functions
  const validateEmail = (email: string): string | true => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!email) return 'Email is required';
    if (!emailRegex.test(email)) return 'Invalid email format';
    return true;
  };

  const validatePassword = (pwd: string): string | true => {
    if (!pwd) return 'Password is required';
    if (pwd.length < 8) return 'Password must be at least 8 characters';
    if (!/[a-z]/.test(pwd)) return 'Password must contain at least one lowercase letter';
    if (!/[A-Z]/.test(pwd)) return 'Password must contain at least one uppercase letter';
    if (!/\d/.test(pwd)) return 'Password must contain at least one number';
    if (!/[@$!%*?&]/.test(pwd)) return 'Password must contain at least one special character (@$!%*?&)';
    return true;
  };

  const validateConfirmPassword = (confirmPwd: string): string | true => {
    if (!confirmPwd) return 'Please confirm your password';
    if (confirmPwd !== newPassword) return 'Passwords do not match';
    return true;
  };

  // Handle request reset submission
  const onRequestReset = async (data: RequestResetFormData) => {
    setIsSubmitting(true);

    try {
      await requestPasswordReset(data.email);
      success('Password reset link sent! Check your email.');
      setIsSubmitting(false);
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || err.response?.data?.message || 'Failed to send reset link. Please try again.';
      showError(errorMessage);
      setIsSubmitting(false);
    }
  };

  // Handle password reset submission
  const onResetPassword = async (data: ResetFormData) => {
    if (!resetToken) {
      showError('Invalid or missing reset token');
      return;
    }

    setIsSubmitting(true);

    try {
      await resetPassword({
        token: resetToken,
        newPassword: data.newPassword,
      });
      
      success('Password reset successful! Redirecting to login...');
      
      setTimeout(() => {
        router.push('/auth/login');
      }, 1500);
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || err.response?.data?.message || 'Failed to reset password. The link may have expired.';
      showError(errorMessage);
      setIsSubmitting(false);
    }
  };

  // Password strength indicator component
  const PasswordStrengthIndicator = () => {
    if (!passwordStrength) return null;

    const strengthConfig = {
      weak: { color: 'bg-red-500', text: 'Weak', width: '33.33%' },
      medium: { color: 'bg-yellow-500', text: 'Medium', width: '66.66%' },
      strong: { color: 'bg-green-500', text: 'Strong', width: '100%' },
    };

    const config = strengthConfig[passwordStrength];

    return (
      <div className="mt-2">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-soft-gray">Password Strength:</span>
          <span className={`text-xs font-medium ${
            passwordStrength === 'weak' ? 'text-red-500' :
            passwordStrength === 'medium' ? 'text-yellow-500' :
            'text-green-500'
          }`}>
            {config.text}
          </span>
        </div>
        <div className="h-2 bg-navy-black rounded-full overflow-hidden">
          <div
            className={`h-full ${config.color} transition-all duration-300`}
            style={{ width: config.width }}
          />
        </div>
      </div>
    );
  };

  // Render request reset form (no token)
  if (!resetToken) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-navy-black dark:bg-navy-black light:bg-slate-50">
        <div className="w-full max-w-md">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">Reset Password</h1>
            <p className="text-soft-gray">Enter your email to receive a reset link</p>
          </div>

          {/* Request Reset Form */}
          <div className="glass rounded-xl p-8">
            <form onSubmit={requestResetForm.handleSubmit(onRequestReset)} className="space-y-6">
              {/* Email */}
              <Input
                label="Email Address"
                type="email"
                placeholder="john@example.com"
                error={requestResetForm.formState.errors.email?.message}
                {...requestResetForm.register('email', {
                  validate: validateEmail,
                })}
              />

              {/* Submit Button */}
              <Button
                type="submit"
                variant="primary"
                className="w-full"
                isLoading={isSubmitting}
                disabled={isSubmitting}
              >
                Send Reset Link
              </Button>
            </form>

            {/* Back to Login Link */}
            <div className="mt-6 text-center">
              <a
                href="/auth/login"
                className="text-sm text-royal-blue hover:text-primary-hover transition-smooth font-medium"
              >
                ← Back to login
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render reset password form (with token)
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-navy-black dark:bg-navy-black light:bg-slate-50">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Set New Password</h1>
          <p className="text-soft-gray">Enter your new password below</p>
        </div>

        {/* Reset Password Form */}
        <div className="glass rounded-xl p-8">
          <form onSubmit={resetPasswordForm.handleSubmit(onResetPassword)} className="space-y-6">
            {/* New Password */}
            <div>
              <div className="relative">
                <Input
                  label="New Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your new password"
                  error={resetPasswordForm.formState.errors.newPassword?.message}
                  {...resetPasswordForm.register('newPassword', {
                    validate: validatePassword,
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-[42px] text-soft-gray hover:text-foreground transition-smooth focus:outline-none focus:ring-2 focus:ring-royal-blue rounded p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
              <PasswordStrengthIndicator />
            </div>

            {/* Confirm Password */}
            <div className="relative">
              <Input
                label="Confirm New Password"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Confirm your new password"
                error={resetPasswordForm.formState.errors.confirmPassword?.message}
                {...resetPasswordForm.register('confirmPassword', {
                  validate: validateConfirmPassword,
                })}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-[42px] text-soft-gray hover:text-foreground transition-smooth focus:outline-none focus:ring-2 focus:ring-royal-blue rounded p-1"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              className="w-full"
              isLoading={isSubmitting}
              disabled={isSubmitting}
            >
              Reset Password
            </Button>
          </form>

          {/* Back to Login Link */}
          <div className="mt-6 text-center">
            <a
              href="/auth/login"
              className="text-sm text-royal-blue hover:text-primary-hover transition-smooth font-medium"
            >
              ← Back to login
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
