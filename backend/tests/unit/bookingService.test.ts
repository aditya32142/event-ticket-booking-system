import { describe, expect, it } from 'vitest';
import { calculateTotalPrice } from '../../src/domain/money.js';
import type { ConflictError } from '../../src/domain/errors.js';
import {
  BookingService,
  type BookingTxRepository,
  type TransactionRunner,
} from '../../src/modules/bookings/bookingService.js';

describe('Money & BookingService boundaries (BK-03, BK-11, BK-12)', () => {
  it('BK-03: computes exact decimal total without floating-point drift (19.99 * 3 = 59.97)', () => {
    expect(calculateTotalPrice(19.99, 3)).toBe(59.97);
    expect(calculateTotalPrice(0.1, 3)).toBe(0.3);
  });

  it('BK-11 & BK-12: rejects booking at exact start time (409 EVENT_STARTED) and allows 1s before', async () => {
    const frozenNow = new Date('2026-12-20T10:00:00.000Z');
    const events = [
      {
        id: 'evt-now',
        code: 'EV-NOW',
        name: 'Now',
        venue: 'Hall',
        category: 'concert' as const,
        dateTime: new Date('2026-12-20T10:00:00.000Z'),
        ticketPrice: 100,
        seatsAvailable: 10,
      },
      {
        id: 'evt-future',
        code: 'EV-FUT',
        name: 'Future',
        venue: 'Hall',
        category: 'concert' as const,
        dateTime: new Date('2026-12-20T10:00:01.000Z'),
        ticketPrice: 100,
        seatsAvailable: 10,
      },
    ];

    const fakeRunner: TransactionRunner = {
      async run(fn) {
        const tx: BookingTxRepository = {
          reserveEventSeats(eventId, tickets, now) {
            const evt = events.find(
              (e) =>
                e.id === eventId &&
                e.seatsAvailable >= tickets &&
                e.dateTime.getTime() > now.getTime(),
            );
            if (!evt) return Promise.resolve(null);
            evt.seatsAvailable -= tickets;
            return Promise.resolve({ ...evt });
          },
          findEventForFailureReason(eventId) {
            const evt = events.find((e) => e.id === eventId);
            return Promise.resolve(evt ? { ...evt } : null);
          },
          createBooking(input) {
            return Promise.resolve({
              id: 'bk-1',
              eventId: input.eventId,
              tickets: input.tickets,
              unitPrice: input.unitPrice,
              totalPrice: input.totalPrice,
              status: 'confirmed',
              bookedAt: input.bookedAt,
              cancelledAt: null,
            });
          },
        };
        return fn(tx);
      },
    };

    const service = new BookingService(fakeRunner, { now: () => frozenNow });

    await expect(service.book('user-1', 'evt-now', 1)).rejects.toMatchObject({
      statusCode: 409,
      code: 'EVENT_STARTED',
    } satisfies Partial<ConflictError>);

    const result = await service.book('user-1', 'evt-future', 1);
    expect(result.status).toBe('confirmed');
    expect(result.canCancel).toBe(true);
  });

  it('CAN-06: rejects cancel at exact event start time (409 EVENT_STARTED) and allows 1s before', async () => {
    const frozenNow = new Date('2026-12-20T10:00:00.000Z');
    const fakeRunner: TransactionRunner = {
      async run(fn) {
        const tx: BookingTxRepository = {
          reserveEventSeats: () => Promise.resolve(null),
          findEventForFailureReason: () => Promise.resolve(null),
          createBooking: () => Promise.reject(new Error('not used')),
        };
        return fn(tx);
      },
    };
    const service = new BookingService(fakeRunner, { now: () => frozenNow });

    await expect(service.cancel('user-1', 'bk-now')).rejects.toMatchObject({
      statusCode: 409,
      code: 'EVENT_STARTED',
    } satisfies Partial<ConflictError>);

    const cancelled = await service.cancel('user-1', 'bk-ahead');
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.canCancel).toBe(false);
  });
});
