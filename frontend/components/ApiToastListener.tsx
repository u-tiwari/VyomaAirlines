'use client';

import { useApiToast } from '@/lib/hooks/useApiToast';

/**
 * Component that listens for API client events and displays toast notifications
 * This should be included in the root layout to enable global error handling
 */
export function ApiToastListener() {
  useApiToast();
  return null;
}
