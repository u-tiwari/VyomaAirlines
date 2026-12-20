'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import { getTicket, downloadTicketPDF, TicketData } from '@/lib/api/tickets';
import DigitalTicket from '@/components/ticket/DigitalTicket';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';

/**
 * Ticket Page
 * 
 * Displays digital ticket for a booking:
 * - Fetches ticket data by booking ID
 * - Verifies user authentication and ownership
 * - Displays DigitalTicket component
 * - Provides PDF download functionality
 * - Shows loading and error states
 * 
 * Requirements: 12.1-12.6, 13.3, 13.4
 */
export default function TicketPage() {
  const router = useRouter();
  const params = useParams();
  const bookingId = params.id as string;
  const { user, isLoading: authLoading } = useAuth();

  const [ticket, setTicket] = useState<TicketData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  /**
   * Redirect to login if not authenticated
   */
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login');
    }
  }, [user, authLoading, router]);

  /**
   * Fetch ticket data
   */
  useEffect(() => {
    if (!user || !bookingId) return;

    const fetchTicket = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await getTicket(bookingId);
        setTicket(data);
      } catch (err: any) {
        console.error('Failed to fetch ticket:', err);
        const errorMessage = err.response?.data?.error || 'Failed to load ticket';
        setError(errorMessage);

        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('toast:error', {
            detail: { message: errorMessage }
          }));
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchTicket();
  }, [user, bookingId]);

  /**
   * Handle PDF download
   */
  const handleDownloadPDF = async () => {
    if (!bookingId) return;

    try {
      setIsDownloading(true);

      // Fetch PDF blob
      const blob = await downloadTicketPDF(bookingId);

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ticket-${bookingId}.pdf`;
      document.body.appendChild(link);
      link.click();

      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      // Show success message
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('toast:success', {
          detail: { message: 'Ticket downloaded successfully!' }
        }));
      }
    } catch (err: any) {
      console.error('Failed to download ticket:', err);
      const errorMessage = err.response?.data?.error || 'Failed to download ticket';

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('toast:error', {
          detail: { message: errorMessage }
        }));
      }
    } finally {
      setIsDownloading(false);
    }
  };

  /**
   * Handle share ticket (Web Share API)
   */
  const handleShareTicket = async () => {
    if (!ticket) return;

    try {
      if (navigator.share) {
        await navigator.share({
          title: `Flight Ticket - ${ticket.flight.flightNumber}`,
          text: `My flight from ${ticket.flight.origin} to ${ticket.flight.destination}`,
          url: window.location.href,
        });
      } else {
        // Fallback: Copy link to clipboard
        await navigator.clipboard.writeText(window.location.href);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('toast:success', {
            detail: { message: 'Link copied to clipboard!' }
          }));
        }
      }
    } catch (err) {
      console.error('Failed to share:', err);
    }
  };

  // Show loading state
  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-navy-black dark:bg-navy-black light:bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading your ticket...</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (error || !ticket) {
    return (
      <div className="min-h-screen bg-navy-black dark:bg-navy-black light:bg-slate-50 flex items-center justify-center px-4">
        <Card className="max-w-md w-full p-8 text-center">
          <div className="text-red-400 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Ticket Not Found</h2>
          <p className="text-gray-400 mb-6">{error || 'The ticket you are looking for does not exist or you do not have permission to view it.'}</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button variant="secondary" onClick={() => router.push('/profile/bookings')} className="flex-1">
              View My Bookings
            </Button>
            <Button variant="primary" onClick={() => router.push('/flights/search')} className="flex-1">
              Book New Flight
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', color: 'var(--txt-1)', padding: '64px 24px' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <button
              onClick={() => router.push('/profile/bookings')}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                color: 'var(--txt-3)', background: 'transparent',
                border: 'none', cursor: 'pointer', fontSize: '14px',
                fontWeight: 500, padding: 0,
                transition: 'color 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.color = 'var(--txt-1)'}
              onMouseLeave={(e) => e.currentTarget.style.color = 'var(--txt-3)'}
            >
              <svg style={{ width: '18px', height: '18px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Bookings
            </button>
          </div>
          <h1 style={{ fontFamily: 'var(--font-syne)', fontSize: '36px', fontWeight: 800, margin: '0 0 8px 0', color: 'var(--txt-1)' }}>Your Digital Ticket</h1>
          <p style={{ fontSize: '15px', color: 'var(--txt-3)', margin: 0 }}>Present this ticket at the airport for boarding</p>
        </div>

        {/* Digital Ticket */}
        <div style={{ marginBottom: '48px' }}>
          <DigitalTicket booking={ticket as any} qrCode={ticket.qrCode} />
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '48px' }}>
          <Button
            variant="primary"
            onClick={handleDownloadPDF}
            disabled={isDownloading}
            style={{ flex: 1, minWidth: '200px' }}
          >
            {isDownloading ? (
              <>
                <div style={{
                  width: '18px', height: '18px', border: '2px solid rgba(255,255,255,0.3)',
                  borderTopColor: '#fff', borderRadius: '50%',
                  animation: 'spin 1s linear infinite', marginRight: '8px'
                }}></div>
                Downloading...
              </>
            ) : (
              <>
                <svg style={{ width: '18px', height: '18px', marginRight: '8px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Download PDF
              </>
            )}
          </Button>
          <Button
            variant="secondary"
            onClick={handleShareTicket}
            style={{ flex: 1, minWidth: '200px' }}
          >
            <svg style={{ width: '18px', height: '18px', marginRight: '8px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
            Share Ticket
          </Button>
          <Button
            variant="secondary"
            onClick={() => router.push('/flights/search')}
            style={{ flex: 1, minWidth: '200px' }}
          >
            <svg style={{ width: '18px', height: '18px', marginRight: '8px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Book Another Flight
          </Button>
        </div>

        {/* Help Section */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold text-white mb-4">Need Help?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex gap-3">
              <svg className="w-6 h-6 text-blue-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <div>
                <p className="text-sm font-medium text-white mb-1">Email Support</p>
                <p className="text-sm text-gray-400">support@airline.com</p>
              </div>
            </div>
            <div className="flex gap-3">
              <svg className="w-6 h-6 text-blue-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              <div>
                <p className="text-sm font-medium text-white mb-1">Phone Support</p>
                <p className="text-sm text-gray-400">1-800-FLY-NOW</p>
              </div>
            </div>
            <div className="flex gap-3">
              <svg className="w-6 h-6 text-blue-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="text-sm font-medium text-white mb-1">FAQ</p>
                <p className="text-sm text-gray-400">Visit our help center</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
