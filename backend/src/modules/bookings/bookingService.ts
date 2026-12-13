import { hasEventStarted } from '../../domain/bookingPolicy.js';
import type { Clock } from '../../domain/clock.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../domain/errors.js';
import { calculateTotalPrice } from '../../domain/money.js';
import { extractTicketCode, generateBookingTicketPdf } from '../../services/ticketPassService.js';
import type { UserRole } from '../../services/tokenService.js';
import type { EventCategoryDto } from '../events/eventService.js';
import type { NotificationService } from '../notifications/notificationService.js';
import { toBookingDto } from './bookingMappers.js';
import type { AttendeeInput, SeatSelectionInput } from './bookingSchemas.js';

export type BookingStatusDto = 'confirmed' | 'cancelled';

export interface BookingTicketDTO {
  id: string;
  seatId: string | null;
  seatLabel: string;
  categoryName: string;
  unitPrice: number;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string | null;
}

export interface BookingEventSummaryDTO {
  id: string;
  code: string;
  name: string;
  venue: string;
  organizerName: string;
  category: EventCategoryDto;
  dateTime: string;
  imageUrl?: string | null;
  hasAssignedSeating?: boolean;
}

export interface BookingDTO {
  id: string;
  eventId: string;
  ticketCode: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatusDto;
  bookedAt: string;
  cancelledAt: string | null;
  checkedInAt: string | null;
  canCancel: boolean;
  items?: BookingTicketDTO[];
  event: BookingEventSummaryDTO;
}

export interface TicketValidationResult {
  valid: true;
  booking: BookingDTO;
  attendee: {
    name: string;
    email: string;
  };
}

export interface ReservedEventRow {
  id: string;
  code: string;
  name: string;
  venue: string;
  organizerName?: string;
  category: EventCategoryDto;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface ClaimedSeatRow {
  id: string;
  seatLabel: string;
  categoryName: string;
  price: number;
}

export interface PersistedBookingWithEvent {
  id: string;
  userId: string;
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

export interface BookingWithAttendee extends PersistedBookingWithEvent {
  ticketCode: string;
  checkedInAt: Date | null;
  attendee: {
    name: string;
    email: string;
  };
}

export interface BookingTxRepository {
  reserveEventSeats(eventId: string, tickets: number, now: Date): Promise<ReservedEventRow | null>;
  findEventForFailureReason(
    eventId: string,
  ): Promise<{
    id: string;
    dateTime: Date;
    seatsAvailable: number;
    hasAssignedSeating?: boolean;
  } | null>;
  reserveAssignedSeats?(
    eventId: string,
    seatIds: string[],
    now: Date,
  ): Promise<{ event: ReservedEventRow; claimedSeats: ClaimedSeatRow[] }>;
  findUserEmail?(userId: string): Promise<string | null>;
  createBooking(input: {
    userId: string;
    eventId: string;
    tickets: number;
    unitPrice: number;
    totalPrice: number;
    bookedAt: Date;
    items?: Array<{
      seatId: string | null;
      seatLabel: string;
      categoryName: string;
      unitPrice: number;
      attendeeName: string;
      attendeeEmail: string;
      attendeePhone: string | null;
    }>;
  }): Promise<{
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
  }>;
  findBookingWithEvent(bookingId: string): Promise<PersistedBookingWithEvent | null>;
  markCancelledIfConfirmed(bookingId: string, cancelledAt: Date): Promise<number>;
  addAvailableSeats(eventId: string, tickets: number): Promise<void>;
  releaseAssignedSeats?(eventId: string, seatIds: string[]): Promise<void>;
}

export interface TransactionRunner {
  run<T>(fn: (tx: BookingTxRepository) => Promise<T>): Promise<T>;
}

export interface BookingQueryRepository {
  listByUser(userId: string): Promise<PersistedBookingWithEvent[]>;
  findWithAttendeeById?(bookingId: string): Promise<BookingWithAttendee | null>;
  findWithAttendeeByTicketCode?(ticketCode: string): Promise<BookingWithAttendee | null>;
  markCheckedIn?(bookingId: string, checkedInAt: Date): Promise<number>;
}

/**
 * Coordinates transactional ticket booking, cancellation, PDF/QR passes, and notifications.
 */
export class BookingService {
  constructor(
    private readonly txRunner: TransactionRunner,
    private readonly clock: Clock,
    private readonly queryRepo?: BookingQueryRepository,
    private readonly notifications?: NotificationService,
    private readonly frontendUrl: string = 'https://geteventix.vercel.app',
  ) {}

  async listMyBookings(userId: string): Promise<BookingDTO[]> {
    const now = this.clock.now();
    const rows = this.queryRepo ? await this.queryRepo.listByUser(userId) : [];
    return rows.map((row) => toBookingDto(row, now));
  }

  async book(
    userId: string,
    eventId: string,
    tickets: number,
    attendees?: AttendeeInput[],
  ): Promise<BookingDTO> {
    const now = this.clock.now();

    const result = await this.txRunner.run(async (tx) => {
      const reserved = await tx.reserveEventSeats(eventId, tickets, now);

      if (!reserved) {
        const existing = await tx.findEventForFailureReason(eventId);
        if (!existing) {
          throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
        }
        if (existing.hasAssignedSeating) {
          throw new ValidationError('Please select specific seats for this event', [
            { field: 'selections', message: 'Please select specific seats for this event' },
          ]);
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
      const accountEmail =
        attendees?.some((a) => !a.attendeeEmail) && tx.findUserEmail
          ? ((await tx.findUserEmail(userId)) ?? 'customer@eventix.app')
          : 'customer@eventix.app';
      const items = attendees?.map((att, idx) => ({
        seatId: null,
        seatLabel: `GA-${idx + 1}`,
        categoryName: 'General Admission',
        unitPrice,
        attendeeName: att.attendeeName,
        attendeeEmail: att.attendeeEmail ?? accountEmail,
        attendeePhone: att.attendeePhone ?? null,
      }));
      const created = await tx.createBooking({
        userId,
        eventId,
        tickets,
        unitPrice,
        totalPrice,
        bookedAt: now,
        items,
      });

      return toBookingDto(
        {
          ...created,
          event: reserved,
        },
        now,
      );
    });

    await this.dispatchBookingNotification(userId, result);
    return result;
  }

  async bookAssignedSeats(
    userId: string,
    eventId: string,
    selections: SeatSelectionInput[],
  ): Promise<BookingDTO> {
    const now = this.clock.now();

    const result = await this.txRunner.run(async (tx) => {
      if (!tx.reserveAssignedSeats) {
        throw new ValidationError('Assigned seat booking is unavailable');
      }
      const { event, claimedSeats } = await tx.reserveAssignedSeats(
        eventId,
        selections.map((s) => s.seatId),
        now,
      );

      const needsAccountEmail = selections.some((sel) => !sel.attendeeEmail);
      const fallbackEmail =
        needsAccountEmail && tx.findUserEmail
          ? ((await tx.findUserEmail(userId)) ?? 'customer@eventix.app')
          : 'customer@eventix.app';

      const claimedById = new Map(claimedSeats.map((s) => [s.id, s]));
      const items = selections.map((sel) => {
        const seat = claimedById.get(sel.seatId)!;
        return {
          seatId: seat.id,
          seatLabel: seat.seatLabel,
          categoryName: seat.categoryName,
          unitPrice: seat.price,
          attendeeName: sel.attendeeName,
          attendeeEmail: sel.attendeeEmail ?? fallbackEmail,
          attendeePhone: sel.attendeePhone ?? null,
        };
      });

      // Backend strictly computes total from database seat category prices.
      const totalCents = items.reduce((sum, item) => sum + Math.round(item.unitPrice * 100), 0);
      const totalPrice = totalCents / 100;
      const unitPrice = Math.round(totalCents / items.length) / 100;

      const created = await tx.createBooking({
        userId,
        eventId,
        tickets: items.length,
        unitPrice,
        totalPrice,
        bookedAt: now,
        items,
      });

      return toBookingDto(
        {
          ...created,
          event,
        },
        now,
      );
    });

    await this.dispatchBookingNotification(userId, result);
    return result;
  }

  private async dispatchBookingNotification(userId: string, result: BookingDTO): Promise<void> {
    if (!this.notifications) return;
    await Promise.all([
      this.notifications
        .dispatch([
          {
            userId,
            type: 'BOOKING_CONFIRMED',
            title: `Booking confirmed: ${result.event.name}`,
            message: `Confirmed ${result.tickets} ticket${result.tickets === 1 ? '' : 's'} for ${result.event.name}. Pass code: ${result.ticketCode}.`,
            eventId: result.eventId,
            bookingId: result.id,
          },
        ])
        .catch(() => {
          // Notification persistence must never revert a committed ticket booking.
        }),
      this.notifications.notifyAdmins?.({
        type: 'BOOKING_CONFIRMED',
        title: `New booking: ${result.event.name}`,
        message: `${result.tickets} ticket${result.tickets === 1 ? '' : 's'} booked (${result.ticketCode}).`,
        eventId: result.eventId,
        bookingId: result.id,
      })?.catch(() => {}) ?? Promise.resolve(),
    ]);
  }

  async cancel(userId: string, bookingId: string): Promise<BookingDTO> {
    const now = this.clock.now();

    const cancelled = await this.txRunner.run(async (tx) => {
      const booking = await tx.findBookingWithEvent(bookingId);
      if (!booking) {
        throw new NotFoundError('BOOKING_NOT_FOUND', 'Booking not found');
      }
      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }
      if (booking.status === 'cancelled') {
        throw new ConflictError('ALREADY_CANCELLED', 'Booking has already been cancelled');
      }
      if (hasEventStarted(booking.event.dateTime, now)) {
        throw new ConflictError(
          'EVENT_STARTED',
          'Cannot cancel a booking after the event has started',
        );
      }

      const changed = await tx.markCancelledIfConfirmed(bookingId, now);
      if (changed === 0) {
        throw new ConflictError('ALREADY_CANCELLED', 'Booking has already been cancelled');
      }

      const seatIds = (booking.items ?? [])
        .map((item) => item.seatId)
        .filter((sid): sid is string => Boolean(sid));
      if (seatIds.length > 0 && tx.releaseAssignedSeats) {
        await tx.releaseAssignedSeats(booking.eventId, seatIds);
      } else {
        await tx.addAvailableSeats(booking.eventId, booking.tickets);
      }

      return toBookingDto(
        {
          ...booking,
          status: 'cancelled',
          cancelledAt: now,
        },
        now,
      );
    });

    if (this.notifications) {
      await Promise.all([
        this.notifications
          .dispatch([
            {
              userId,
              type: 'BOOKING_CANCELLED',
              title: `Booking cancelled: ${cancelled.event.name}`,
              message: `Cancelled ${cancelled.tickets} ticket${cancelled.tickets === 1 ? '' : 's'} for ${cancelled.event.name}. Seats have been returned.`,
              eventId: cancelled.eventId,
              bookingId: cancelled.id,
            },
          ])
          .catch(() => {
            // Notification persistence must never revert a committed cancellation.
          }),
        this.notifications.notifyAdmins?.({
          type: 'BOOKING_CANCELLED',
          title: `Booking cancelled: ${cancelled.event.name}`,
          message: `${cancelled.tickets} ticket${cancelled.tickets === 1 ? '' : 's'} (${cancelled.ticketCode}) cancelled by customer.`,
          eventId: cancelled.eventId,
          bookingId: cancelled.id,
        })?.catch(() => {}) ?? Promise.resolve(),
      ]);
    }

    return cancelled;
  }

  async generateTicketPdf(
    callerId: string,
    callerRole: UserRole,
    bookingId: string,
  ): Promise<{ filename: string; buffer: Buffer }> {
    if (!this.queryRepo?.findWithAttendeeById) {
      throw new NotFoundError('BOOKING_NOT_FOUND', 'Booking not found');
    }

    const record = await this.queryRepo.findWithAttendeeById(bookingId);
    if (!record) {
      throw new NotFoundError('BOOKING_NOT_FOUND', 'Booking not found');
    }
    if (record.userId !== callerId && callerRole !== 'admin') {
      throw new ForbiddenError('You do not have permission to download this ticket');
    }

    const baseUrl = this.frontendUrl.replace(/\/+$/, '');
    const buffer = await generateBookingTicketPdf({
      ticketCode: record.ticketCode,
      bookingId: record.id,
      attendeeName: record.attendee.name,
      attendeeEmail: record.attendee.email,
      tickets: record.tickets,
      unitPrice: record.unitPrice,
      totalPrice: record.totalPrice,
      status: record.status,
      bookedAt: record.bookedAt,
      checkedInAt: record.checkedInAt,
      passUrl: `${baseUrl}/pass/${record.ticketCode}`,
      items: record.items ?? [],
      event: {
        code: record.event.code,
        name: record.event.name,
        venue: record.event.venue,
        organizerName: record.event.organizerName ?? 'Eventix Live',
        category: record.event.category,
        dateTime: record.event.dateTime,
        imageUrl: record.event.imageUrl ?? null,
        hasAssignedSeating: record.event.hasAssignedSeating ?? false,
      },
    });

    return {
      filename: `eventix-${record.ticketCode}.pdf`,
      buffer,
    };
  }

  async getPublicPass(rawCode: string): Promise<BookingDTO & { attendeeName: string }> {
    if (!this.queryRepo?.findWithAttendeeByTicketCode) {
      throw new NotFoundError('TICKET_NOT_FOUND', 'Ticket pass not found');
    }

    const ticketCode = extractTicketCode(rawCode);
    const record = await this.queryRepo.findWithAttendeeByTicketCode(ticketCode);
    if (!record) {
      throw new NotFoundError('TICKET_NOT_FOUND', 'No booking matches that ticket code');
    }

    const dto = toBookingDto(record, this.clock.now());
    return {
      ...dto,
      items: dto.items?.map((item) => ({
        ...item,
        attendeeEmail: '',
        attendeePhone: null,
      })),
      attendeeName:
        record.attendee?.name ??
        record.items?.[0]?.attendeeName ??
        'Eventix Guest',
    };
  }

  async validateTicket(rawCode: string): Promise<TicketValidationResult> {
    if (!this.queryRepo?.findWithAttendeeByTicketCode || !this.queryRepo.markCheckedIn) {
      throw new NotFoundError('TICKET_NOT_FOUND', 'Ticket pass not found');
    }

    const ticketCode = extractTicketCode(rawCode);
    const record = await this.queryRepo.findWithAttendeeByTicketCode(ticketCode);
    if (!record) {
      throw new NotFoundError('TICKET_NOT_FOUND', 'No booking matches that ticket code');
    }
    if (record.status === 'cancelled') {
      throw new ConflictError('TICKET_CANCELLED', 'This booking pass has been cancelled');
    }
    if (record.checkedInAt) {
      throw new ConflictError('ALREADY_CHECKED_IN', 'This ticket pass has already been checked in');
    }

    const now = this.clock.now();
    const updated = await this.queryRepo.markCheckedIn(record.id, now);
    if (updated === 0) {
      throw new ConflictError('ALREADY_CHECKED_IN', 'This ticket pass has already been checked in');
    }

    return {
      valid: true,
      booking: toBookingDto({ ...record, checkedInAt: now }, now),
      attendee: record.attendee,
    };
  }
}
