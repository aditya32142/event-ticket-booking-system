import { canCancelBooking } from '../../domain/bookingPolicy.js';
import type { EventCategoryDto } from '../events/eventService.js';
import type { BookingDTO, BookingStatusDto } from './bookingService.js';

export interface BookingDtoSource {
  id: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatusDto;
  bookedAt: Date;
  cancelledAt: Date | null;
  event: {
    id: string;
    code: string;
    name: string;
    venue: string;
    category: EventCategoryDto;
    dateTime: Date;
  };
}

/**
 * Maps a domain/repository booking + event summary into a serialized BookingDTO with live canCancel flag.
 */
export function toBookingDto(source: BookingDtoSource, now: Date): BookingDTO {
  return {
    id: source.id,
    eventId: source.eventId,
    tickets: source.tickets,
    unitPrice: source.unitPrice,
    totalPrice: source.totalPrice,
    status: source.status,
    bookedAt: source.bookedAt.toISOString(),
    cancelledAt: source.cancelledAt ? source.cancelledAt.toISOString() : null,
    canCancel: canCancelBooking(source.status, source.event.dateTime, now),
    event: {
      id: source.event.id,
      code: source.event.code,
      name: source.event.name,
      venue: source.event.venue,
      category: source.event.category,
      dateTime: source.event.dateTime.toISOString(),
    },
  };
}
