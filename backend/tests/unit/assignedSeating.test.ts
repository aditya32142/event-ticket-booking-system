import { describe, expect, it, vi } from 'vitest';
import { bookTicketsSchema } from '../../src/modules/bookings/bookingSchemas.js';
import { BookingService } from '../../src/modules/bookings/bookingService.js';
import { toEventDto } from '../../src/modules/events/eventMappers.js';
import type { Event } from '../../src/generated/prisma/client.js';

describe('Assigned Seating & Multi-Attendee Unit Tests', () => {
  it('validates mandatory name/email and optional international phone formats in bookTicketsSchema', () => {
    const seatA = '11111111-1111-4111-8111-111111111111';
    const seatB = '22222222-2222-4222-8222-222222222222';

    const valid = bookTicketsSchema.safeParse({
      selections: [
        {
          seatId: seatA,
          attendeeName: 'Asha Sharma',
          attendeeEmail: 'Asha@Example.com',
          attendeePhone: '+91 98765 43210',
        },
        {
          seatId: seatB,
          attendeeName: 'Rohan Verma',
          attendeeEmail: 'rohan@example.com',
          attendeePhone: '',
        },
      ],
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.selections?.[0]?.attendeePhone).toBe('+91 98765 43210');
      expect(valid.data.selections?.[1]?.attendeePhone).toBeNull();
    }

    const badPhone = bookTicketsSchema.safeParse({
      selections: [
        {
          seatId: seatA,
          attendeeName: 'Asha',
          attendeeEmail: 'asha@example.com',
          attendeePhone: 'abc-12',
        },
      ],
    });
    expect(badPhone.success).toBe(false);

    const dupSeats = bookTicketsSchema.safeParse({
      selections: [
        { seatId: seatA, attendeeName: 'A', attendeeEmail: 'a@example.com' },
        { seatId: seatA, attendeeName: 'B', attendeeEmail: 'b@example.com' },
      ],
    });
    expect(dupSeats.success).toBe(false);
  });

  it('computes startingPrice from lowest currently available tier and shifts up when cheapest tier sells out', () => {
    const baseEvent = {
      id: 'evt-1',
      code: 'EV-TIER',
      name: 'Tiered Show',
      venue: 'Arena',
      organizerName: 'Eventix Live',
      category: 'CONCERT',
      dateTime: new Date('2026-12-25T18:00:00.000Z'),
      ticketPrice: { toString: () => '500.00' },
      seatsAvailable: 12,
      totalSeats: 15,
      hasAssignedSeating: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as unknown as Event;

    const withAll = toEventDto(baseEvent, [
      { id: 't1', name: 'Regular', price: 500, color: '#64748b', availableCount: 5, totalCount: 5 },
      { id: 't2', name: 'Silver', price: 1000, color: '#6366f1', availableCount: 4, totalCount: 5 },
      { id: 't3', name: 'Gold', price: 2000, color: '#d97706', availableCount: 3, totalCount: 5 },
    ]);
    expect(withAll.startingPrice).toBe(500);

    const regularSoldOut = toEventDto(baseEvent, [
      { id: 't1', name: 'Regular', price: 500, color: '#64748b', availableCount: 0, totalCount: 5 },
      { id: 't2', name: 'Silver', price: 1000, color: '#6366f1', availableCount: 4, totalCount: 5 },
      { id: 't3', name: 'Gold', price: 2000, color: '#d97706', availableCount: 3, totalCount: 5 },
    ]);
    expect(regularSoldOut.startingPrice).toBe(1000);
  });

  it('computes backend total across mixed seat categories and releases assigned seats on cancel', async () => {
    const releaseAssignedSeats = vi.fn().mockResolvedValue(undefined);
    const createBooking = vi.fn().mockImplementation(
      (input: {
        eventId: string;
        tickets: number;
        unitPrice: number;
        totalPrice: number;
        bookedAt: Date;
        items?: Array<Record<string, unknown>>;
      }) =>
        Promise.resolve({
          id: 'bkg-1',
          eventId: input.eventId,
          ticketCode: 'ETX-SEAT123',
          tickets: input.tickets,
          unitPrice: input.unitPrice,
          totalPrice: input.totalPrice,
          status: 'confirmed' as const,
          bookedAt: input.bookedAt,
          cancelledAt: null,
          checkedInAt: null,
          items: (input.items ?? []).map((it, idx) => ({
            id: `item-${idx}`,
            seatId: (it.seatId as string | null) ?? null,
            seatLabel: (it.seatLabel as string) ?? '',
            categoryName: (it.categoryName as string) ?? '',
            unitPrice: (it.unitPrice as number) ?? 0,
            attendeeName: (it.attendeeName as string) ?? '',
            attendeeEmail: (it.attendeeEmail as string) ?? '',
            attendeePhone: (it.attendeePhone as string | null) ?? null,
          })),
        }),
    );

    const tx = {
      reserveEventSeats: vi.fn(),
      findEventForFailureReason: vi.fn(),
      reserveAssignedSeats: vi.fn().mockResolvedValue({
        event: {
          id: 'evt-1',
          code: 'EV-1',
          name: 'Symphony Night',
          venue: 'Grand Hall',
          organizerName: 'Eventix Live',
          category: 'concert' as const,
          dateTime: new Date('2026-12-25T18:00:00.000Z'),
          ticketPrice: 500,
          seatsAvailable: 8,
        },
        claimedSeats: [
          { id: 'seat-a1', seatLabel: 'A1', categoryName: 'Regular', price: 500 },
          { id: 'seat-g1', seatLabel: 'G1', categoryName: 'Gold', price: 1500 },
        ],
      }),
      createBooking,
      findBookingWithEvent: vi.fn().mockResolvedValue({
        id: 'bkg-1',
        userId: 'user-1',
        eventId: 'evt-1',
        ticketCode: 'ETX-SEAT123',
        tickets: 2,
        unitPrice: 1000,
        totalPrice: 2000,
        status: 'confirmed',
        bookedAt: new Date('2026-12-12T10:00:00.000Z'),
        cancelledAt: null,
        items: [
          {
            id: 'item-0',
            seatId: 'seat-a1',
            seatLabel: 'A1',
            categoryName: 'Regular',
            unitPrice: 500,
            attendeeName: 'Asha',
            attendeeEmail: 'asha@example.com',
            attendeePhone: null,
          },
          {
            id: 'item-1',
            seatId: 'seat-g1',
            seatLabel: 'G1',
            categoryName: 'Gold',
            unitPrice: 1500,
            attendeeName: 'Rohan',
            attendeeEmail: 'rohan@example.com',
            attendeePhone: '+91 9876543210',
          },
        ],
        event: {
          id: 'evt-1',
          code: 'EV-1',
          name: 'Symphony Night',
          venue: 'Grand Hall',
          organizerName: 'Eventix Live',
          category: 'concert' as const,
          dateTime: new Date('2026-12-25T18:00:00.000Z'),
        },
      }),
      markCancelledIfConfirmed: vi.fn().mockResolvedValue(1),
      addAvailableSeats: vi.fn(),
      releaseAssignedSeats,
    };

    const service = new BookingService(
      { run: (fn) => fn(tx) },
      { now: () => new Date('2026-12-12T10:00:00.000Z') },
    );

    const booked = await service.bookAssignedSeats('user-1', 'evt-1', [
      {
        seatId: 'seat-a1',
        attendeeName: 'Asha',
        attendeeEmail: 'asha@example.com',
        attendeePhone: null,
      },
      {
        seatId: 'seat-g1',
        attendeeName: 'Rohan',
        attendeeEmail: 'rohan@example.com',
        attendeePhone: '+91 9876543210',
      },
    ]);

    expect(booked.totalPrice).toBe(2000);
    expect(booked.items).toHaveLength(2);

    await service.cancel('user-1', 'bkg-1');
    expect(releaseAssignedSeats).toHaveBeenCalledWith('evt-1', ['seat-a1', 'seat-g1']);
  });
});
