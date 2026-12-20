'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useBooking } from '@/lib/hooks/useBooking';
import { useAuth } from '@/lib/hooks/useAuth';
import type { PassengerInfo } from '@/lib/api/bookings';
import { BookingSteps } from '@/app/booking/seats/page';
import { VyomaInput } from '@/components/ui/VyomaInput';
import { useForm } from 'react-hook-form';

interface PassengerFormData extends PassengerInfo {
  nationality: string;
}

export default function PassengerInfoPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { bookingState, isLoaded, setPassenger, canProceedToPassenger, isSeatLockValid } = useBooking();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<PassengerFormData>({
    defaultValues: bookingState.passengerInfo ? {
      ...bookingState.passengerInfo,
      nationality: (bookingState.passengerInfo as any).nationality || ''
    } : undefined,
  });

  useEffect(() => {
    if (!authLoading && !user) router.push('/auth/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!canProceedToPassenger()) { router.push('/flights/search'); return; }
    if (!isSeatLockValid()) {
      window.dispatchEvent(new CustomEvent('toast:error', { detail: { message: 'Seat reservation expired. Please select again.' } }));
      router.push('/flights/search');
    }
  }, [isLoaded, canProceedToPassenger, isSeatLockValid, router]);

  const onSubmit = async (data: PassengerInfo) => {
    setIsSubmitting(true);
    setPassenger(data);
    router.push('/booking/payment');
  };

  const S = { fontFamily: 'var(--font-dm-sans)' };
  const cardStyle = {
    background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '16px',
    padding: '24px', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
    boxShadow: 'var(--card-shadow)',
  };

  if (authLoading || !isLoaded) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: '40px', height: '40px', borderRadius: '50%', border: '3px solid var(--border)', borderTopColor: 'var(--accent)', animation: 'spin 0.8s linear infinite' }} />
      <style jsx global>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (!user || !canProceedToPassenger()) return null;

  const { selectedFlight, selectedSeat } = bookingState;

  return (
    <div style={{ minHeight: '100vh', paddingTop: '80px', paddingBottom: '60px', position: 'relative' }}>
      <div className="dot-grid" aria-hidden="true" />
      <div className="orb orb-1" aria-hidden="true" />

      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '0 24px', position: 'relative', zIndex: 1 }}>
        <button onClick={() => router.back()} style={{ ...S, fontSize: '13px', color: 'var(--txt-2)', background: 'none', border: 'none', cursor: 'pointer', marginBottom: '16px', padding: 0 }}>← Back</button>
        <h1 style={{ fontFamily: 'var(--font-syne)', fontSize: '30px', fontWeight: 800, color: 'var(--txt-1)', letterSpacing: '-0.02em', marginBottom: '24px' }}>
          Passenger Information
        </h1>

        <BookingSteps current={3} />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px', alignItems: 'start' }}>
          {/* Form */}
          <div style={cardStyle}>
            <h2 style={{ fontFamily: 'var(--font-syne)', fontSize: '18px', fontWeight: 700, color: 'var(--txt-1)', marginBottom: '20px' }}>Traveller Details</h2>
            <form onSubmit={handleSubmit(onSubmit)} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <VyomaInput id="p-name" label="Full Name (as on passport)" type="text" placeholder="Riya Sharma"
                error={errors.fullName?.message}
                {...register('fullName', { required: 'Full name is required' })} />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <VyomaInput id="p-age" label="Age" type="number" placeholder="25"
                  error={errors.age?.message}
                  {...register('age', { required: 'Age required', min: { value: 1, message: 'Invalid age' }, max: { value: 120, message: 'Invalid age' }, valueAsNumber: true })} />

                <div>
                  <label style={{ display: 'block', ...S, fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--txt-2)', marginBottom: '7px' }}>
                    Gender
                  </label>
                  <select
                    {...register('gender', { required: 'Gender is required' })}
                    style={{ width: '100%', padding: '13px 16px', background: 'var(--input-bg)', border: `1px solid ${errors.gender ? 'rgba(239,68,68,0.6)' : 'var(--border)'}`, borderRadius: '11px', ...S, fontSize: '15px', color: 'var(--txt-1)', outline: 'none' }}
                  >
                    <option value="">Select...</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                  {errors.gender && <p style={{ ...S, fontSize: '12px', color: '#ef4444', marginTop: '5px' }}>{errors.gender.message}</p>}
                </div>
              </div>

              <VyomaInput id="p-passport" label="Passport Number" type="text" placeholder="P1234567"
                error={errors.passportNumber?.message}
                {...register('passportNumber', { required: 'Passport number required' })} />

              <VyomaInput id="p-nationality" label="Nationality" type="text" placeholder="Indian"
                error={errors.nationality?.message}
                {...register('nationality', { required: 'Nationality required' })} />

              <button type="submit" disabled={isSubmitting} style={{
                width: '100%', padding: '14px', borderRadius: '12px', border: 'none',
                background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
                ...S, fontSize: '15px', fontWeight: 600, color: '#fff',
                cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.7 : 1,
                boxShadow: '0 0 24px var(--accent-glow)', transition: 'all 0.25s',
              }}>
                {isSubmitting ? '⟳ Saving...' : 'Continue to Payment →'}
              </button>
            </form>
          </div>

          {/* Summary */}
          <div style={{ ...cardStyle, position: 'sticky', top: '90px' }}>
            <h2 style={{ fontFamily: 'var(--font-syne)', fontSize: '18px', fontWeight: 700, color: 'var(--txt-1)', marginBottom: '18px' }}>Booking Summary</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
              {[
                { label: 'Flight', value: `${selectedFlight?.airlineName} ${selectedFlight?.flightNumber}` },
                { label: 'Route', value: `${selectedFlight?.origin} → ${selectedFlight?.destination}` },
                { label: 'Departure', value: selectedFlight?.departureTime ? new Date(selectedFlight.departureTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'N/A' },
                { label: 'Seat', value: `${selectedSeat?.seatNumber} (${selectedSeat?.class})` },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p style={{ ...S, fontSize: '11px', color: 'var(--txt-2)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '3px' }}>{label}</p>
                  <p style={{ ...S, fontSize: '14px', fontWeight: 600, color: 'var(--txt-1)' }}>{value}</p>
                </div>
              ))}
            </div>
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ ...S, fontSize: '14px', color: 'var(--txt-2)' }}>Total</span>
                <span style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '20px', fontWeight: 700, color: 'var(--accent)' }}>
                  ₹{selectedFlight?.price?.toFixed(0)}
                </span>
              </div>
            </div>
            <div style={{ marginTop: '14px', padding: '10px 14px', background: 'var(--accent-soft)', borderRadius: '10px', ...S, fontSize: '12px', color: 'var(--txt-2)' }}>
              🔒 Your information is encrypted & secure
            </div>
          </div>
        </div>
      </div>
      <style jsx global>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
