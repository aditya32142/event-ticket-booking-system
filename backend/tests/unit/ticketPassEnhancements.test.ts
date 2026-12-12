import { describe, expect, it, vi } from 'vitest';
import { BookingService, type BookingQueryRepository } from '../../src/modules/bookings/bookingService.js';
import { extractTicketCode, generateBookingTicketPdf } from '../../src/services/ticketPassService.js';

describe('Ticket pass & QR scan flow (RED)', () => {
  it('extractTicketCode parses pass URLs, JSON payloads, and plain ticket codes', () => {
    expect(extractTicketCode('https://geteventix.vercel.app/pass/ETX-9B270A0037')).toBe(
      'ETX-9B270A0037',
    );
    expect(extractTicketCode('/pass/etx-9b270a0037')).toBe('ETX-9B270A0037');
    expect(
      extractTicketCode(
        JSON.stringify({ ticketCode: 'ETX-9B270A0037', bookingId: 'b1', eventCode: 'CON-ROCK26' }),
      ),
    ).toBe('ETX-9B270A0037');
    expect(extractTicketCode('ETX-9B270A0037')).toBe('ETX-9B270A0037');
    expect(extractTicketCode('{invalid-json')).toBe('{INVALID-JSON');
  });

  it('generateBookingTicketPdf renders event banner (data URL & fallback) and seat details into a valid PDF', async () => {
    const onePxPngDataUrl =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

    const withImage = await generateBookingTicketPdf({
      ticketCode: 'ETX-9B270A0037',
      bookingId: 'b1',
      attendeeName: 'Aditya Wattamwar',
      attendeeEmail: 'aditya@example.com',
      tickets: 2,
      unitPrice: 1499,
      totalPrice: 2998,
      status: 'confirmed',
      bookedAt: new Date('2026-12-12T10:00:00.000Z'),
      checkedInAt: null,
      passUrl: 'https://geteventix.vercel.app/pass/ETX-9B270A0037',
      items: [
        {
          seatLabel: 'C3',
          categoryName: 'Silver',
          unitPrice: 1499,
          attendeeName: 'Aditya Wattamwar',
          attendeeEmail: 'aditya@example.com',
        },
        {
          seatLabel: 'C4',
          categoryName: 'Silver',
          unitPrice: 1499,
          attendeeName: 'Asha Sharma',
          attendeeEmail: 'aditya@example.com',
        },
      ],
      event: {
        code: 'CON-ROCK26',
        name: 'Midnight Symphony & Indie Rock Live',
        venue: 'JLN Outdoor Arena, New Delhi',
        organizerName: 'Eventix Live',
        category: 'concert',
        dateTime: new Date('2026-12-18T14:49:00.000Z'),
        imageUrl: onePxPngDataUrl,
        hasAssignedSeating: true,
      },
    });

    expect(withImage.subarray(0, 5).toString('utf8')).toBe('%PDF-');

    const fallback = await generateBookingTicketPdf({
      ticketCode: 'ETX-9B270A0038',
      bookingId: 'b2',
      attendeeName: 'Aditya Wattamwar',
      attendeeEmail: 'aditya@example.com',
      tickets: 1,
      unitPrice: 0,
      totalPrice: 0,
      status: 'confirmed',
      bookedAt: new Date('2026-12-12T10:00:00.000Z'),
      checkedInAt: null,
      event: {
        code: 'FREE-MEET1',
        name: 'Open Source Craftsmanship Meetup',
        venue: 'Community Hub, Pune',
        organizerName: 'Eventix Live',
        category: 'conference',
        dateTime: new Date('2026-12-20T14:49:00.000Z'),
        imageUrl: null,
        hasAssignedSeating: false,
      },
    });
    expect(fallback.subarray(0, 5).toString('utf8')).toBe('%PDF-');

    const onePxBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(onePxBuffer, { status: 200, headers: { 'content-type': 'image/png' } }),
      )
      .mockRejectedValueOnce(new Error('network error'));

    const httpBanner = await generateBookingTicketPdf({
      ticketCode: 'ETX-9B270A0039',
      bookingId: 'b3',
      attendeeName: 'Aditya Wattamwar',
      attendeeEmail: 'aditya@example.com',
      tickets: 1,
      unitPrice: 500,
      totalPrice: 500,
      status: 'confirmed',
      bookedAt: new Date('2026-12-12T10:00:00.000Z'),
      checkedInAt: new Date('2026-12-12T11:00:00.000Z'),
      event: {
        code: 'HTTP-IMG',
        name: 'HTTP Banner Event',
        venue: 'Arena',
        organizerName: 'Eventix Live',
        category: 'concert',
        dateTime: new Date('2026-12-20T14:49:00.000Z'),
        imageUrl: 'https://example.com/banner.png',
      },
    });
    expect(httpBanner.subarray(0, 5).toString('utf8')).toBe('%PDF-');

    const failedFetchBanner = await generateBookingTicketPdf({
      ticketCode: 'ETX-9B270A0040',
      bookingId: 'b4',
      attendeeName: 'Aditya Wattamwar',
      attendeeEmail: 'aditya@example.com',
      tickets: 1,
      unitPrice: 500,
      totalPrice: 500,
      status: 'confirmed',
      bookedAt: new Date('2026-12-12T10:00:00.000Z'),
      checkedInAt: null,
      event: {
        code: 'HTTP-ERR',
        name: 'HTTP Error Banner',
        venue: 'Arena',
        organizerName: 'Eventix Live',
        category: 'concert',
        dateTime: new Date('2026-12-20T14:49:00.000Z'),
        imageUrl: 'https://example.com/fail.png',
      },
    });
    expect(failedFetchBanner.subarray(0, 5).toString('utf8')).toBe('%PDF-');
    fetchSpy.mockRestore();

    const corruptDataUrl = await generateBookingTicketPdf({
      ticketCode: 'ETX-9B270A0041',
      bookingId: 'b5',
      attendeeName: 'Aditya Wattamwar',
      attendeeEmail: 'aditya@example.com',
      tickets: 1,
      unitPrice: 500,
      totalPrice: 500,
      status: 'confirmed',
      bookedAt: new Date('2026-12-12T10:00:00.000Z'),
      checkedInAt: null,
      event: {
        code: 'BAD-IMG',
        name: 'Corrupt Image Fallback',
        venue: 'Arena',
        organizerName: 'Eventix Live',
        category: 'concert',
        dateTime: new Date('2026-12-20T14:49:00.000Z'),
        imageUrl: 'data:image/png;base64,bm90LWEtcG5n',
      },
    });
    expect(corruptDataUrl.subarray(0, 5).toString('utf8')).toBe('%PDF-');
  });

  it('BookingService.getPublicPass returns pass details by ticketCode', async () => {
    const queryRepo = {
      listByUser: vi.fn(),
      findWithAttendeeById: vi.fn(),
      findWithAttendeeByTicketCode: vi.fn().mockResolvedValue({
        id: 'b1',
        userId: 'u1',
        eventId: 'e1',
        ticketCode: 'ETX-9B270A0037',
        tickets: 1,
        unitPrice: 1499,
        totalPrice: 1499,
        status: 'confirmed',
        bookedAt: new Date('2026-12-12T10:00:00.000Z'),
        cancelledAt: null,
        checkedInAt: null,
        attendee: {
          name: 'Aditya Wattamwar',
          email: 'aditya@example.com',
        },
        items: [
          {
            id: 'i1',
            seatId: 's1',
            seatLabel: 'C3',
            categoryName: 'Silver',
            unitPrice: 1499,
            attendeeName: 'Aditya Wattamwar',
            attendeeEmail: 'aditya@example.com',
            attendeePhone: null,
          },
        ],
        event: {
          id: 'e1',
          code: 'CON-ROCK26',
          name: 'Midnight Symphony',
          venue: 'JLN Arena',
          organizerName: 'Eventix Live',
          category: 'concert',
          dateTime: new Date('2026-12-18T14:49:00.000Z'),
          imageUrl: 'https://example.com/rock.jpg',
          hasAssignedSeating: true,
        },
      }),
      checkInByTicketCode: vi.fn(),
    } as unknown as BookingQueryRepository;

    const service = new BookingService(
      { run: vi.fn() },
      { now: () => new Date('2026-12-12T10:00:00.000Z') },
      queryRepo,
    );

    const pass = await service.getPublicPass('etx-9b270a0037');
    expect(pass.ticketCode).toBe('ETX-9B270A0037');
    expect(pass.event.imageUrl).toBe('https://example.com/rock.jpg');
    expect(pass.items?.[0]?.seatLabel).toBe('C3');

    (queryRepo.findWithAttendeeByTicketCode as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
    await expect(service.getPublicPass('ETX-MISSING')).rejects.toThrow(/No booking matches/i);
  });
});
