import QRCode from 'qrcode';

/**
 * Ticket data structure for QR code generation
 */
export interface TicketData {
  ticketId: string;
  bookingId: string;
  passengerName: string;
  flightNumber: string;
  seatNumber: string;
  departureTime: Date;
}

/**
 * Generates a QR code for a digital ticket
 * 
 * @param ticketData - The ticket information to encode in the QR code
 * @returns Promise<string> - Base64 data URL of the QR code PNG image
 * 
 * @example
 * ```typescript
 * const qrCodeDataUrl = await generateTicketQRCode({
 *   ticketId: 'TKT-123456',
 *   bookingId: 'BKG-789012',
 *   passengerName: 'John Doe',
 *   flightNumber: 'AA123',
 *   seatNumber: '12A',
 *   departureTime: new Date('2024-06-15T10:00:00Z')
 * });
 * ```
 */
export async function generateTicketQRCode(ticketData: TicketData): Promise<string> {
  // Format the ticket data as a JSON string for QR code encoding
  const qrContent = JSON.stringify({
    ticketId: ticketData.ticketId,
    bookingId: ticketData.bookingId,
    passenger: ticketData.passengerName,
    flight: ticketData.flightNumber,
    seat: ticketData.seatNumber,
    departure: ticketData.departureTime.toISOString()
  });

  try {
    // Generate QR code with high error correction level (H = 30% recovery)
    const dataUrl = await QRCode.toDataURL(qrContent, {
      errorCorrectionLevel: 'H',
      type: 'image/png',
      margin: 1,
      width: 300
    });

    return dataUrl;
  } catch (error) {
    throw new Error(`Failed to generate QR code: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
