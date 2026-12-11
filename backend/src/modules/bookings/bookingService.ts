import type { Clock } from '../../domain/clock.js';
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
 * BookingService stub; throws until GREEN implementation.
 */
export class BookingService {
  constructor(
    private readonly _txRunner: TransactionRunner,
    private readonly _clock: Clock,
  ) {}

  book(_userId: string, _eventId: string, _tickets: number): Promise<BookingDTO> {
    return Promise.reject(new Error('BookingService.book not implemented'));
  }
}
