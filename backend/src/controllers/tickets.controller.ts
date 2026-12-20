import { Response } from 'express';
import { pool } from '../config/database';
import { logger } from '../utils/logger';
import { generateTicketQRCode } from '../utils/qrcode';
import { AuthRequest } from '../middleware/auth';

/**
 * Tickets Controller
 * Handles digital ticket generation with QR codes
 * Requirements: 12.1, 12.2, 13.3, 13.4
 */

/**
 * GET /api/tickets/:bookingId
 * Generate and return a complete digital ticket with QR code for a booking
 * 
 * Requirements: 12.1, 12.2, 13.3, 13.4
 */
export async function getTicket(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { bookingId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
      return;
    }

    logger.info('Fetching ticket', { bookingId, userId });

    // Validate bookingId format (UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(bookingId)) {
      res.status(400).json({
        success: false,
        error: 'Invalid booking ID format',
      });
      return;
    }

    // Query booking with all details (flight, seat, passenger, payment)
    const result = await pool.query(
      `SELECT 
        b.id as booking_id,
        b.user_id,
        b.ticket_id,
        b.booking_date,
        b.passenger_name,
        b.passenger_age,
        b.passenger_gender,
        b.passenger_passport,
        b.passenger_email,
        b.passenger_phone,
        f.airline_name,
        f.flight_number,
        f.origin,
        f.destination,
        f.departure_time,
        f.arrival_time,
        f.aircraft_type,
        s.seat_number,
        s.seat_class,
        p.amount,
        p.transaction_id
       FROM bookings b
       JOIN flights f ON b.flight_id = f.id
       JOIN seats s ON b.seat_id = s.id
       JOIN payments p ON b.payment_id = p.id
       WHERE b.id = $1`,
      [bookingId]
    );

    // Check if booking exists
    if (result.rows.length === 0) {
      logger.warn('Booking not found', { bookingId, userId });
      res.status(404).json({
        success: false,
        error: 'Booking not found',
      });
      return;
    }

    const row = result.rows[0];

    // Verify booking ownership
    if (row.user_id !== userId) {
      logger.warn('Unauthorized ticket access attempt', {
        bookingId,
        userId,
        ownerId: row.user_id,
      });
      res.status(403).json({
        success: false,
        error: 'Forbidden: Booking belongs to another user',
      });
      return;
    }

    // Generate QR code
    let qrCode: string;
    try {
      qrCode = await generateTicketQRCode({
        ticketId: row.ticket_id,
        bookingId: row.booking_id,
        passengerName: row.passenger_name,
        flightNumber: row.flight_number,
        seatNumber: row.seat_number,
        departureTime: row.departure_time,
      });
    } catch (qrError) {
      logger.error('QR code generation failed', {
        bookingId,
        error: qrError instanceof Error ? qrError.message : 'Unknown error',
      });
      res.status(500).json({
        success: false,
        error: 'Failed to generate QR code',
      });
      return;
    }

    // Return complete ticket object
    const ticket = {
      ticketId: row.ticket_id,
      bookingId: row.booking_id,
      qrCode,
      passenger: {
        name: row.passenger_name,
        age: row.passenger_age,
        gender: row.passenger_gender,
        passport: row.passenger_passport,
        email: row.passenger_email,
        phone: row.passenger_phone,
      },
      flight: {
        airlineName: row.airline_name,
        flightNumber: row.flight_number,
        origin: row.origin,
        destination: row.destination,
        departureTime: row.departure_time,
        arrivalTime: row.arrival_time,
        aircraftType: row.aircraft_type,
      },
      seat: {
        seatNumber: row.seat_number,
        seatClass: row.seat_class,
      },
      payment: {
        amount: parseFloat(row.amount),
        transactionId: row.transaction_id,
      },
      bookingDate: row.booking_date,
    };

    logger.info('Ticket generated successfully', {
      bookingId,
      ticketId: row.ticket_id,
      userId,
    });

    res.status(200).json({
      success: true,
      ticket,
    });
  } catch (error) {
    logger.error('Failed to generate ticket', {
      bookingId: req.params.bookingId,
      userId: req.user?.userId,
      error: error instanceof Error ? error.message : 'Unknown error',
    });

    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
}

/**
 * GET /api/tickets/:bookingId/download
 * Generate and download a PDF ticket for a booking
 * 
 * Requirements: 12.1, 12.2, 12.4, 12.6, 13.4
 */
export async function downloadTicketPDF(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { bookingId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
      return;
    }

    logger.info('Generating PDF ticket', { bookingId, userId });

    // Validate bookingId format (UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(bookingId)) {
      res.status(400).json({
        success: false,
        error: 'Invalid booking ID format',
      });
      return;
    }

    // Query booking with all details
    const result = await pool.query(
      `SELECT 
        b.id as booking_id,
        b.user_id,
        b.ticket_id,
        b.booking_date,
        b.passenger_name,
        b.passenger_age,
        b.passenger_gender,
        b.passenger_passport,
        b.passenger_email,
        b.passenger_phone,
        f.airline_name,
        f.flight_number,
        f.origin,
        f.destination,
        f.departure_time,
        f.arrival_time,
        f.aircraft_type,
        s.seat_number,
        s.seat_class,
        p.amount,
        p.transaction_id
       FROM bookings b
       JOIN flights f ON b.flight_id = f.id
       JOIN seats s ON b.seat_id = s.id
       JOIN payments p ON b.payment_id = p.id
       WHERE b.id = $1`,
      [bookingId]
    );

    if (result.rows.length === 0) {
      logger.warn('Booking not found for PDF', { bookingId, userId });
      res.status(404).json({
        success: false,
        error: 'Booking not found',
      });
      return;
    }

    const row = result.rows[0];

    // Verify booking ownership
    if (row.user_id !== userId) {
      logger.warn('Unauthorized PDF download attempt', {
        bookingId,
        userId,
        ownerId: row.user_id,
      });
      res.status(403).json({
        success: false,
        error: 'Forbidden: Booking belongs to another user',
      });
      return;
    }

    // Generate QR code
    let qrCodeDataURL: string;
    try {
      qrCodeDataURL = await generateTicketQRCode({
        ticketId: row.ticket_id,
        bookingId: row.booking_id,
        passengerName: row.passenger_name,
        flightNumber: row.flight_number,
        seatNumber: row.seat_number,
        departureTime: row.departure_time,
      });
    } catch (qrError) {
      logger.error('QR code generation failed for PDF', {
        bookingId,
        error: qrError instanceof Error ? qrError.message : 'Unknown error',
      });
      res.status(500).json({
        success: false,
        error: 'Failed to generate QR code',
      });
      return;
    }

    // Generate PDF
    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ size: 'A4', margin: 50 });

    // Set response headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="ticket-${row.ticket_id}.pdf"`
    );

    // Pipe PDF to response
    doc.pipe(res);

    // Add content to PDF
    // Header with airline branding
    doc
      .fontSize(28)
      .fillColor('#1E3A8A')
      .text('E-TICKET', { align: 'center' });

    doc.moveDown(0.5);

    // Ticket ID
    doc
      .fontSize(10)
      .fillColor('#666666')
      .text(`Ticket ID: ${row.ticket_id}`, { align: 'center' });

    doc.moveDown(2);

    // Passenger Information Section
    doc
      .fontSize(16)
      .fillColor('#000000')
      .text('Passenger Information', { underline: true });

    doc.moveDown(0.5);
    doc
      .fontSize(12)
      .fillColor('#333333')
      .text(`Name: ${row.passenger_name}`)
      .text(`Age: ${row.passenger_age}`)
      .text(`Gender: ${row.passenger_gender}`)
      .text(`Passport: ${row.passenger_passport}`)
      .text(`Email: ${row.passenger_email}`)
      .text(`Phone: ${row.passenger_phone}`);

    doc.moveDown(2);

    // Flight Information Section
    doc
      .fontSize(16)
      .fillColor('#000000')
      .text('Flight Information', { underline: true });

    doc.moveDown(0.5);
    doc
      .fontSize(12)
      .fillColor('#333333')
      .text(`Airline: ${row.airline_name}`)
      .text(`Flight Number: ${row.flight_number}`)
      .text(`Aircraft: ${row.aircraft_type}`)
      .text(`From: ${row.origin}`)
      .text(`To: ${row.destination}`)
      .text(`Departure: ${new Date(row.departure_time).toLocaleString('en-US', {
        dateStyle: 'full',
        timeStyle: 'short',
      })}`)
      .text(`Arrival: ${new Date(row.arrival_time).toLocaleString('en-US', {
        dateStyle: 'full',
        timeStyle: 'short',
      })}`);

    doc.moveDown(2);

    // Seat Information Section
    doc
      .fontSize(16)
      .fillColor('#000000')
      .text('Seat Information', { underline: true });

    doc.moveDown(0.5);
    doc
      .fontSize(12)
      .fillColor('#333333')
      .text(`Seat Number: ${row.seat_number}`)
      .text(`Class: ${row.seat_class.toUpperCase()}`);

    doc.moveDown(2);

    // Payment Information Section
    doc
      .fontSize(16)
      .fillColor('#000000')
      .text('Payment Information', { underline: true });

    doc.moveDown(0.5);
    doc
      .fontSize(12)
      .fillColor('#333333')
      .text(`Amount Paid: $${parseFloat(row.amount).toFixed(2)}`)
      .text(`Transaction ID: ${row.transaction_id}`)
      .text(`Booking Date: ${new Date(row.booking_date).toLocaleDateString('en-US', {
        dateStyle: 'full',
      })}`);

    doc.moveDown(2);

    // QR Code
    try {
      // Extract base64 data from data URL
      const base64Data = qrCodeDataURL.split(',')[1];
      const qrBuffer = Buffer.from(base64Data, 'base64');

      doc
        .fontSize(14)
        .fillColor('#000000')
        .text('Boarding Pass QR Code', { align: 'center' });

      doc.moveDown(0.5);

      // Add QR code image
      doc.image(qrBuffer, {
        fit: [200, 200],
        align: 'center',
        valign: 'center',
      });

      doc.moveDown(1);
    } catch (qrImageError) {
      logger.error('Failed to embed QR code in PDF', {
        bookingId,
        error: qrImageError instanceof Error ? qrImageError.message : 'Unknown error',
      });
      // Continue without QR code
      doc
        .fontSize(12)
        .fillColor('#999999')
        .text('QR code unavailable', { align: 'center' });
    }

    // Footer
    doc.moveDown(2);
    doc
      .fontSize(10)
      .fillColor('#666666')
      .text('Please present this ticket at check-in', { align: 'center' })
      .text('Thank you for choosing our airline!', { align: 'center' });

    // Add page border
    doc
      .rect(30, 30, doc.page.width - 60, doc.page.height - 60)
      .stroke('#1E3A8A');

    // Finalize PDF
    doc.end();

    logger.info('PDF ticket generated successfully', {
      bookingId,
      ticketId: row.ticket_id,
      userId,
    });
  } catch (error) {
    logger.error('Failed to generate PDF ticket', {
      bookingId: req.params.bookingId,
      userId: req.user?.userId,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    });

    // Only send error response if headers haven't been sent
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  }
}
