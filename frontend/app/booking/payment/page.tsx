'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useBooking } from '@/lib/hooks/useBooking';
import { useAuth } from '@/lib/hooks/useAuth';
import { createBooking } from '@/lib/api/bookings';
import type { PaymentInfo } from '@/lib/api/bookings';
import { BookingSteps } from '@/app/booking/seats/page';
import { VyomaInput } from '@/components/ui/VyomaInput';
import { useForm } from 'react-hook-form';

function formatPrice(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}

interface PaymentFormData extends Omit<PaymentInfo, 'expiryMonth' | 'expiryYear'> {
  expiryDate: string;
}

export default function PaymentPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { bookingState, isLoaded, canProceedToPayment, isSeatLockValid, setBookingResult, clearBooking } = useBooking();
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardError, setCardError] = useState('');

  const { register, handleSubmit, watch, formState: { errors } } = useForm<PaymentFormData>();

  useEffect(() => {
    if (!authLoading && !user) router.push('/auth/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!canProceedToPayment()) { router.push('/flights/search'); return; }
    if (!isSeatLockValid()) {
      window.dispatchEvent(new CustomEvent('toast:error', { detail: { message: 'Seat reservation expired. Please start over.' } }));
      router.push('/flights/search');
    }
  }, [isLoaded, canProceedToPayment, isSeatLockValid, router]);

  const onSubmit = async (payment: any) => {
    setIsProcessing(true);
    setCardError('');
    try {
      const { selectedFlight, selectedSeat, seatLockId, passengerInfo } = bookingState;
      if (!selectedFlight || !selectedSeat || !seatLockId || !passengerInfo) {
        throw new Error('Missing booking information');
      }

      // Parse MM/YY into month and year for the API
      const [month, year] = payment.expiryDate.split('/');
      const formattedPayment: PaymentInfo = {
        method: payment.method || 'credit_card',
        cardNumber: payment.cardNumber,
        cardholderName: payment.cardholderName,
        expiryMonth: parseInt(month, 10),
        expiryYear: parseInt(`20${year}`, 10),
        cvv: payment.cvv,
      };

      const response = await createBooking({
        flightId: selectedFlight.id,
        seatId: selectedSeat.id,
        lockId: seatLockId,
        passenger: passengerInfo,
        payment: formattedPayment,
      });
      setBookingResult(response.bookingId, response.ticketId);
      window.dispatchEvent(new CustomEvent('toast:success', { detail: { message: '🎉 Booking confirmed! Your ticket is ready.' } }));
      router.push(`/tickets/${response.bookingId}`);
      setTimeout(() => clearBooking(), 1000);
    } catch (error: any) {
      const msg = error.response?.data?.error || error.message || 'Payment failed. Please try again.';
      setCardError(msg);
      window.dispatchEvent(new CustomEvent('toast:error', { detail: { message: msg } }));
    } finally {
      setIsProcessing(false);
    }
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

  if (!user || !canProceedToPayment()) return null;

  const { selectedFlight, selectedSeat, passengerInfo } = bookingState;
  const totalPrice = selectedFlight?.price || 0;

  return (
    <div style={{ minHeight: '100vh', paddingTop: '80px', paddingBottom: '60px', position: 'relative' }}>
      <div className="dot-grid" aria-hidden="true" />
      <div className="orb orb-2" aria-hidden="true" />

      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '0 24px', position: 'relative', zIndex: 1 }}>
        <button onClick={() => router.back()} style={{ ...S, fontSize: '13px', color: 'var(--txt-2)', background: 'none', border: 'none', cursor: 'pointer', marginBottom: '16px', padding: 0 }}>← Back</button>
        <h1 style={{ fontFamily: 'var(--font-syne)', fontSize: '30px', fontWeight: 800, color: 'var(--txt-1)', letterSpacing: '-0.02em', marginBottom: '24px' }}>
          Complete Payment
        </h1>

        <BookingSteps current={4} />

        {cardError && (
          <div style={{ ...cardStyle, border: '1px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.05)', marginBottom: '20px', ...S, fontSize: '14px', color: '#ef4444' }}>
            ⚠️ {cardError}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px', alignItems: 'start' }}>
          {/* Payment form */}
          <div style={cardStyle}>
            <h2 style={{ fontFamily: 'var(--font-syne)', fontSize: '18px', fontWeight: 700, color: 'var(--txt-1)', marginBottom: '20px' }}>
              Card Details
            </h2>
            <form onSubmit={handleSubmit(onSubmit)} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <VyomaInput id="pay-name" label="Cardholder Name" type="text" placeholder="Riya Sharma"
                error={errors.cardholderName?.message}
                {...register('cardholderName', { required: 'Cardholder name required' })} />

              <VyomaInput id="pay-number" label="Card Number" type="text" placeholder="1234 5678 9012 3456" maxLength={19}
                error={errors.cardNumber?.message}
                {...register('cardNumber', {
                  required: 'Card number required',
                  pattern: { value: /[\d\s]{16,19}/, message: 'Invalid card number' },
                })} />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <VyomaInput id="pay-expiry" label="Expiry (MM/YY)" type="text" placeholder="12/26" maxLength={5}
                  error={errors.expiryDate?.message}
                  {...register('expiryDate', {
                    required: 'Expiry required',
                    pattern: { value: /^\d{2}\/\d{2}$/, message: 'Format: MM/YY' },
                  })} />

                <VyomaInput id="pay-cvv" label="CVV" type="password" placeholder="•••" maxLength={4}
                  error={errors.cvv?.message}
                  {...register('cvv', {
                    required: 'CVV required',
                    pattern: { value: /^\d{3,4}$/, message: 'Invalid CVV' },
                  })} />
              </div>

              {/* Security badges */}
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', padding: '12px', background: 'var(--accent-soft)', borderRadius: '10px', ...S, fontSize: '12px', color: 'var(--txt-2)' }}>
                <span>🔒 SSL Encrypted</span>
                <span>🛡️ 256-bit Security</span>
                <span>💳 PCI Compliant</span>
              </div>

              <button type="submit" disabled={isProcessing} style={{
                width: '100%', padding: '16px', borderRadius: '12px', border: 'none',
                background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
                ...S, fontSize: '16px', fontWeight: 600, color: '#fff',
                cursor: isProcessing ? 'not-allowed' : 'pointer', opacity: isProcessing ? 0.7 : 1,
                boxShadow: '0 0 28px var(--accent-glow)', transition: 'all 0.25s',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
              }}>
                {isProcessing ? '⟳ Processing...' : `🔒 Pay ${formatPrice(totalPrice)}`}
              </button>
            </form>
          </div>

          {/* Summary */}
          <div style={{ ...cardStyle, position: 'sticky', top: '90px' }}>
            <h2 style={{ fontFamily: 'var(--font-syne)', fontSize: '18px', fontWeight: 700, color: 'var(--txt-1)', marginBottom: '18px' }}>Order Summary</h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '14px' }}>
              {[
                { label: 'Flight', value: `${selectedFlight?.airlineName} ${selectedFlight?.flightNumber ?? ''}` },
                { label: 'Route', value: `${selectedFlight?.origin} → ${selectedFlight?.destination}` },
                { label: 'Departure', value: selectedFlight?.departureTime ? new Date(selectedFlight.departureTime).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : 'N/A' },
                { label: 'Seat', value: `${selectedSeat?.seatNumber ?? ''} (${selectedSeat?.class ?? ''})` },
                { label: 'Passenger', value: passengerInfo?.fullName ?? '' },
              ].map(({ label, value }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                  <span style={{ ...S, fontSize: '12px', color: 'var(--txt-2)', flexShrink: 0 }}>{label}</span>
                  <span style={{ ...S, fontSize: '13px', fontWeight: 600, color: 'var(--txt-1)', textAlign: 'right' }}>{value}</span>
                </div>
              ))}
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ ...S, fontSize: '15px', color: 'var(--txt-1)', fontWeight: 600 }}>Total</span>
              <span style={{ fontFamily: 'var(--font-dm-mono)', fontSize: '22px', fontWeight: 700, color: 'var(--accent)' }}>
                {formatPrice(totalPrice)}
              </span>
            </div>
          </div>
        </div>
      </div>
      <style jsx global>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
