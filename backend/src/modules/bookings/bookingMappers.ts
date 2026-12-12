import { canCancelBooking } from '../../domain/bookingPolicy.js';
import type { EventCategoryDto } from '../events/eventService.js';
import type { BookingDTO, BookingStatusDto, BookingTicketDTO } from './bookingService.js';

export interface BookingDtoSource {
  id: string;
  eventId: string;
  ticketCode?: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatusDto;
  bookedAt: Date;
  cancelledAt: Date | null;
  checkedInAt?: Date | null;
  items?: BookingTicketDTO[];
  event: {
    id: string;
    code: string;
    name: string;
    venue: string;
    organizerName?: string;
    category: EventCategoryDto;
    dateTime: Date;
    imageUrl?: string | null;
    hasAssignedSeating?: boolean;
  };
}

/**
 * Maps a domain/repository booking + event summary into a serialized BookingDTO with live canCancel flag.
 */
export function toBookingDto(source: BookingDtoSource, now: Date): BookingDTO {
  return {
    id: source.id,
    eventId: source.eventId,
    ticketCode: source.ticketCode ?? `ETX-${source.id.replace(/-/g, '').slice(0, 10).toUpperCase()}`,
    tickets: source.tickets,
    unitPrice: source.unitPrice,
    totalPrice: source.totalPrice,
    status: source.status,
    bookedAt: source.bookedAt.toISOString(),
    cancelledAt: source.cancelledAt ? source.cancelledAt.toISOString() : null,
    checkedInAt: source.checkedInAt ? source.checkedInAt.toISOString() : null,
    canCancel: canCancelBooking(source.status, source.event.dateTime, now),
    items: source.items ?? [],
    event: {
      id: source.event.id,
      code: source.event.code,
      name: source.event.name,
      venue: source.event.venue,
      organizerName: source.event.organizerName ?? 'Eventix Live',
      category: source.event.category,
      dateTime: source.event.dateTime.toISOString(),
      imageUrl: source.event.imageUrl ?? null,
      hasAssignedSeating: source.event.hasAssignedSeating ?? false,
    },
  };
}
