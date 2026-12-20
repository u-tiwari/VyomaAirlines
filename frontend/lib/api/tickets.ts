/**
 * Ticket API Service
 * Handles ticket retrieval and PDF download operations
 */

import apiClient from './client';
import { Booking } from './bookings';

export interface TicketData extends Booking {
  qrCode: string;
}

/**
 * Get ticket data by booking ID
 */
export async function getTicket(bookingId: string): Promise<TicketData> {
  const response = await apiClient.get(`/tickets/${bookingId}`);
  return response.data.ticket;
}

/**
 * Download ticket as PDF
 */
export async function downloadTicketPDF(bookingId: string): Promise<Blob> {
  const response = await apiClient.get(`/tickets/${bookingId}/download`, {
    responseType: 'blob',
  });
  return response.data;
}
