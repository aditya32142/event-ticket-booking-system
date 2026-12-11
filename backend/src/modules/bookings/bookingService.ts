import { canCancelBooking, hasEventStarted } from '../../domain/bookingPolicy.js';
import type { Clock } from '../../domain/clock.js';
import { ConflictError, NotFoundError } from '../../domain/errors.js';
import { calculateTotalPrice } from '../../domain/money.js';
import type { EventCategoryDto } from '../events/eventService.js';

export type BookingStatusDto = 'confirmed' | 'cancelled';

export interface BookingEventSummaryDTO {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategoryDto;
  dateTime: string;
}

export interface BookingDTO {
  id: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatusDto;
  bookedAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
  event: BookingEventSummaryDTO;
}

export interface ReservedEventRow {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategoryDto;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface BookingTxRepository {
  reserveEventSeats(eventId: string, tickets: number, now: Date): Promise<ReservedEventRow | null>;
  findEventForFailureReason(
    eventId: string,
  ): Promise<{ id: string; dateTime: Date; seatsAvailable: number } | null>;
  createBooking(input: {
    userId: string;
    eventId: string;
    tickets: number;
    unitPrice: number;
    totalPrice: number;
    bookedAt: Date;
  }): Promise<{
    id: string;
    eventId: string;
    tickets: number;
    unitPrice: number;
    totalPrice: number;
    status: BookingStatusDto;
    bookedAt: Date;
    cancelledAt: Date | null;
  }>;
}

export interface TransactionRunner {
  run<T>(fn: (tx: BookingTxRepository) => Promise<T>): Promise<T>;
}

/**
 * Coordinates transactional ticket booking with atomic seat reservation and price snapshots.
 */
export class BookingService {
  constructor(
    private readonly txRunner: TransactionRunner,
    private readonly clock: Clock,
  ) {}

  async book(userId: string, eventId: string, tickets: number): Promise<BookingDTO> {
    const now = this.clock.now();

    return this.txRunner.run(async (tx) => {
      const reserved = await tx.reserveEventSeats(eventId, tickets, now);

      if (!reserved) {
        const existing = await tx.findEventForFailureReason(eventId);
        if (!existing) {
          throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
        }
        if (hasEventStarted(existing.dateTime, now)) {
          throw new ConflictError('EVENT_STARTED', 'Cannot book an event that has already started');
        }
        if (existing.seatsAvailable === 0) {
          throw new ConflictError('SOLD_OUT', 'Event is sold out');
        }
        throw new ConflictError(
          'INSUFFICIENT_SEATS',
          `Only ${existing.seatsAvailable} seats available`,
          [
            {
              field: 'tickets',
              message: `Only ${existing.seatsAvailable} seats available`,
              seatsAvailable: existing.seatsAvailable,
            },
          ],
        );
      }

      const unitPrice = reserved.ticketPrice;
      const totalPrice = calculateTotalPrice(unitPrice, tickets);
      const created = await tx.createBooking({
        userId,
        eventId,
        tickets,
        unitPrice,
        totalPrice,
        bookedAt: now,
      });

      return {
        id: created.id,
        eventId: created.eventId,
        tickets: created.tickets,
        unitPrice: created.unitPrice,
        totalPrice: created.totalPrice,
        status: created.status,
        bookedAt: created.bookedAt.toISOString(),
        cancelledAt: created.cancelledAt ? created.cancelledAt.toISOString() : null,
        canCancel: canCancelBooking(created.status, reserved.dateTime, now),
        event: {
          id: reserved.id,
          code: reserved.code,
          name: reserved.name,
          venue: reserved.venue,
          category: reserved.category,
          dateTime: reserved.dateTime.toISOString(),
        },
      };
    });
  }

  cancel(_userId: string, _bookingId: string): Promise<BookingDTO> {
    return Promise.reject(new Error('BookingService.cancel not implemented'));
  }
}
