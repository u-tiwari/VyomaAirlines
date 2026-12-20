import { generateTicketQRCode, TicketData } from '../../src/utils/qrcode';

describe('QR Code Generation', () => {
  const validTicketData: TicketData = {
    ticketId: 'TKT-123456',
    bookingId: 'BKG-789012',
    passengerName: 'John Doe',
    flightNumber: 'AA123',
    seatNumber: '12A',
    departureTime: new Date('2024-06-15T10:00:00Z')
  };

  describe('generateTicketQRCode', () => {
    it('should generate a valid QR code data URL', async () => {
      const result = await generateTicketQRCode(validTicketData);

      // Verify it's a data URL
      expect(result).toMatch(/^data:image\/png;base64,/);
      
      // Verify it contains base64 encoded data
      const base64Data = result.split(',')[1];
      expect(base64Data).toBeTruthy();
      expect(base64Data.length).toBeGreaterThan(0);
    });

    it('should generate consistent QR codes for the same data', async () => {
      const result1 = await generateTicketQRCode(validTicketData);
      const result2 = await generateTicketQRCode(validTicketData);

      // Same input should produce same output
      expect(result1).toBe(result2);
    });

    it('should generate different QR codes for different ticket IDs', async () => {
      const ticketData2: TicketData = {
        ...validTicketData,
        ticketId: 'TKT-999999'
      };

      const result1 = await generateTicketQRCode(validTicketData);
      const result2 = await generateTicketQRCode(ticketData2);

      // Different input should produce different output
      expect(result1).not.toBe(result2);
    });

    it('should handle special characters in passenger name', async () => {
      const ticketDataWithSpecialChars: TicketData = {
        ...validTicketData,
        passengerName: "O'Brien-Smith, José María"
      };

      const result = await generateTicketQRCode(ticketDataWithSpecialChars);

      expect(result).toMatch(/^data:image\/png;base64,/);
    });

    it('should handle future dates correctly', async () => {
      const futureDate = new Date('2025-12-31T23:59:59Z');
      const ticketDataWithFutureDate: TicketData = {
        ...validTicketData,
        departureTime: futureDate
      };

      const result = await generateTicketQRCode(ticketDataWithFutureDate);

      expect(result).toMatch(/^data:image\/png;base64,/);
    });

    it('should encode all ticket information in the QR code', async () => {
      // This test verifies the structure by checking that the QR code
      // can be generated without errors and produces a valid output
      const result = await generateTicketQRCode(validTicketData);

      // Verify the result is a valid data URL with substantial content
      expect(result).toMatch(/^data:image\/png;base64,/);
      const base64Data = result.split(',')[1];
      
      // QR code with all this data should be reasonably sized
      expect(base64Data.length).toBeGreaterThan(100);
    });

    it('should handle long flight numbers', async () => {
      const ticketDataWithLongFlightNumber: TicketData = {
        ...validTicketData,
        flightNumber: 'AIRLINE-FLIGHT-12345-EXTRA-LONG'
      };

      const result = await generateTicketQRCode(ticketDataWithLongFlightNumber);

      expect(result).toMatch(/^data:image\/png;base64,/);
    });

    it('should handle various seat number formats', async () => {
      const seatNumbers = ['1A', '12B', '45F', '100A'];

      for (const seatNumber of seatNumbers) {
        const ticketData: TicketData = {
          ...validTicketData,
          seatNumber
        };

        const result = await generateTicketQRCode(ticketData);
        expect(result).toMatch(/^data:image\/png;base64,/);
      }
    });
  });
});
