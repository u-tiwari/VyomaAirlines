/**
 * QR Code Generation Demo
 * 
 * This file demonstrates how to use the QR code generation utility
 * for creating digital ticket QR codes.
 */

import { generateTicketQRCode, TicketData } from '../utils/qrcode';

async function demonstrateQRCodeGeneration() {
  console.log('=== QR Code Generation Demo ===\n');

  // Example 1: Basic ticket QR code
  const ticketData: TicketData = {
    ticketId: 'TKT-ABC123',
    bookingId: 'BKG-XYZ789',
    passengerName: 'Jane Smith',
    flightNumber: 'UA456',
    seatNumber: '15C',
    departureTime: new Date('2024-07-20T14:30:00Z')
  };

  try {
    console.log('Generating QR code for ticket:', ticketData.ticketId);
    const qrCodeDataUrl = await generateTicketQRCode(ticketData);
    
    console.log('✓ QR code generated successfully!');
    console.log('Data URL length:', qrCodeDataUrl.length);
    console.log('Data URL preview:', qrCodeDataUrl.substring(0, 50) + '...\n');

    // Example 2: International flight with special characters
    const internationalTicket: TicketData = {
      ticketId: 'TKT-INT001',
      bookingId: 'BKG-INT999',
      passengerName: 'José María García-López',
      flightNumber: 'LH8901',
      seatNumber: '2A',
      departureTime: new Date('2024-08-15T08:00:00Z')
    };

    console.log('Generating QR code for international ticket:', internationalTicket.ticketId);
    const internationalQR = await generateTicketQRCode(internationalTicket);
    
    console.log('✓ International ticket QR code generated successfully!');
    console.log('Data URL length:', internationalQR.length);
    console.log('Data URL preview:', internationalQR.substring(0, 50) + '...\n');

    // Example 3: Usage in an API endpoint
    console.log('=== Example API Endpoint Usage ===\n');
    console.log(`
// In your tickets controller:
app.get('/api/tickets/:bookingId', async (req, res) => {
  try {
    // Fetch booking data from database
    const booking = await getBookingById(req.params.bookingId);
    
    // Generate QR code
    const qrCode = await generateTicketQRCode({
      ticketId: booking.ticket_id,
      bookingId: booking.id,
      passengerName: booking.passenger_name,
      flightNumber: booking.flight_number,
      seatNumber: booking.seat_number,
      departureTime: booking.departure_time
    });
    
    // Return ticket with QR code
    res.json({
      ticketId: booking.ticket_id,
      qrCode: qrCode, // Base64 data URL
      passenger: booking.passenger_name,
      flight: booking.flight_number,
      seat: booking.seat_number
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate ticket' });
  }
});
    `);

    console.log('=== QR Code Content Format ===\n');
    console.log('The QR code encodes the following JSON structure:');
    console.log(JSON.stringify({
      ticketId: 'TKT-ABC123',
      bookingId: 'BKG-XYZ789',
      passenger: 'Jane Smith',
      flight: 'UA456',
      seat: '15C',
      departure: '2024-07-20T14:30:00.000Z'
    }, null, 2));

  } catch (error) {
    console.error('Error generating QR code:', error);
  }
}

// Run the demo if this file is executed directly
if (require.main === module) {
  demonstrateQRCodeGeneration()
    .then(() => console.log('\n=== Demo completed ==='))
    .catch(console.error);
}

export { demonstrateQRCodeGeneration };
