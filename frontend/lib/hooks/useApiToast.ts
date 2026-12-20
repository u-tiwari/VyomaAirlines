'use client';

import { useEffect } from 'react';
import { useToast } from '@/components/ui/Toast';

/**
 * Hook to integrate API client error events with Toast notifications
 * This hook listens for custom events dispatched by the API client
 * and displays them using the Toast component
 */
export function useApiToast() {
  const toast = useToast();

  useEffect(() => {
    const handleToastError = (event: Event) => {
      const customEvent = event as CustomEvent<{ message: string }>;
      toast.error(customEvent.detail.message);
    };

    const handleToastSuccess = (event: Event) => {
      const customEvent = event as CustomEvent<{ message: string }>;
      toast.success(customEvent.detail.message);
    };

    const handleToastInfo = (event: Event) => {
      const customEvent = event as CustomEvent<{ message: string }>;
      toast.info(customEvent.detail.message);
    };

    const handleToastWarning = (event: Event) => {
      const customEvent = event as CustomEvent<{ message: string }>;
      toast.warning(customEvent.detail.message);
    };

    // Listen for custom toast events from the API client
    window.addEventListener('toast:error', handleToastError);
    window.addEventListener('toast:success', handleToastSuccess);
    window.addEventListener('toast:info', handleToastInfo);
    window.addEventListener('toast:warning', handleToastWarning);

    return () => {
      window.removeEventListener('toast:error', handleToastError);
      window.removeEventListener('toast:success', handleToastSuccess);
      window.removeEventListener('toast:info', handleToastInfo);
      window.removeEventListener('toast:warning', handleToastWarning);
    };
  }, [toast]);
}
