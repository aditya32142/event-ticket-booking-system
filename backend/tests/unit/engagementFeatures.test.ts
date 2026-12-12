import { describe, expect, it } from 'vitest';
import { generateBookingPdfBuffer, parseTicketCodeFromScan } from '../../src/services/ticketPassService.js';

describe('Ticket Pass PDF & QR Helpers Unit Tests', () => {
  it('generates a valid PDF binary buffer embedding booking and QR ticket metadata', async () => {
    const pdf = await generateBookingPdfBuffer({
      ticketCode: 'ETX-AB12CD34EF',
      bookingId: 'b-1',
      tickets: 2,
      unitPrice: 499,
      totalPrice: 998,
      status: 'confirmed',
      bookedAt: '2026-12-12T10:00:00.000Z',
      attendeeName: 'Asha Sharma',
      attendeeEmail: 'asha@example.com',
      event: {
        code: 'EV-ROCK',
        name: 'Indie Rock Live',
        venue: 'City Arena',
        category: 'concert',
        dateTime: '2026-12-25T18:00:00.000Z',
        organizerName: 'Eventix Live',
      },
    });

    expect(pdf.subarray(0, 5).toString('utf8')).toBe('%PDF-');
    expect(pdf.length).toBeGreaterThan(1500);
  });

  it('extracts normalized ticketCode from raw code or QR JSON payload', () => {
    expect(parseTicketCodeFromScan(' etx-ab12cd34ef ')).toBe('ETX-AB12CD34EF');
    expect(
      parseTicketCodeFromScan(JSON.stringify({ ticketCode: 'ETX-9988776655', eventCode: 'EV-1' })),
    ).toBe('ETX-9988776655');
  });
});
