import { randomBytes } from 'node:crypto';
import { hasEventStarted } from '../../domain/bookingPolicy.js';
import { ConflictError, NotFoundError, ValidationError } from '../../domain/errors.js';
import type { EventCategory, Prisma, PrismaClient } from '../../generated/prisma/client.js';
import type { EventCategoryDto } from '../events/eventService.js';
import type {
  BookingQueryRepository,
  BookingStatusDto,
  BookingTicketDTO,
  BookingTxRepository,
  BookingWithAttendee,
  ClaimedSeatRow,
  PersistedBookingWithEvent,
  ReservedEventRow,
  TransactionRunner,
} from './bookingService.js';

interface RawReservedEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  organizerName: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: { toString(): string };
  seatsAvailable: number;
}

const ENUM_TO_CATEGORY: Record<EventCategory, EventCategoryDto> = {
  CONCERT: 'concert',
  CONFERENCE: 'conference',
  SPORTS: 'sports',
  THEATRE: 'theatre',
};

function generateTicketCode(): string {
  return `ETX-${randomBytes(5).toString('hex').toUpperCase()}`;
}

function mapBookingWithEventRow(row: {
  id: string;
  userId: string;
  eventId: string;
  ticketCode: string;
  tickets: number;
  unitPrice: { toString(): string };
  totalPrice: { toString(): string };
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: Date;
  cancelledAt: Date | null;
  checkedInAt: Date | null;
  items?: Array<{
    id: string;
    seatId: string | null;
    seatLabel: string;
    categoryName: string;
    unitPrice: { toString(): string };
    attendeeName: string;
    attendeeEmail: string;
    attendeePhone: string | null;
  }>;
  event: {
    id: string;
    code: string;
    name: string;
    venue: string;
    organizerName: string;
    category: EventCategory;
    dateTime: Date;
    imageUrl: string | null;
    hasAssignedSeating: boolean;
  };
}): PersistedBookingWithEvent {
  return {
    id: row.id,
    userId: row.userId,
    eventId: row.eventId,
    ticketCode: row.ticketCode,
    tickets: row.tickets,
    unitPrice: Number(row.unitPrice.toString()),
    totalPrice: Number(row.totalPrice.toString()),
    status: row.status === 'CANCELLED' ? 'cancelled' : 'confirmed',
    bookedAt: row.bookedAt,
    cancelledAt: row.cancelledAt,
    checkedInAt: row.checkedInAt,
    items: (row.items ?? []).map((item) => ({
      id: item.id,
      seatId: item.seatId,
      seatLabel: item.seatLabel,
      categoryName: item.categoryName,
      unitPrice: Number(item.unitPrice.toString()),
      attendeeName: item.attendeeName,
      attendeeEmail: item.attendeeEmail,
      attendeePhone: item.attendeePhone,
    })),
    event: {
      id: row.event.id,
      code: row.event.code,
      name: row.event.name,
      venue: row.event.venue,
      organizerName: row.event.organizerName,
      category: ENUM_TO_CATEGORY[row.event.category],
      dateTime: row.event.dateTime,
      imageUrl: row.event.imageUrl,
      hasAssignedSeating: row.event.hasAssignedSeating,
    },
  };
}

class PrismaBookingTxRepository implements BookingTxRepository {
  constructor(private readonly tx: Prisma.TransactionClient) {}

  async reserveEventSeats(
    eventId: string,
    tickets: number,
    now: Date,
  ): Promise<ReservedEventRow | null> {
    // Single atomic conditional UPDATE prevents overselling and captures the price snapshot (D-02, R1, R7).
    const rows = await this.tx.$queryRaw<RawReservedEvent[]>`
      UPDATE "events"
      SET "seatsAvailable" = "seatsAvailable" - ${tickets}, "updatedAt" = NOW()
      WHERE "id" = ${eventId}::uuid
        AND "hasAssignedSeating" = false
        AND "seatsAvailable" >= ${tickets}
        AND "dateTime" > ${now}
      RETURNING "id", "code", "name", "venue", "organizerName", "category", "dateTime", "ticketPrice", "seatsAvailable"
    `;
    const row = rows[0];
    if (!row) {
      return null;
    }
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      venue: row.venue,
      organizerName: row.organizerName,
      category: ENUM_TO_CATEGORY[row.category],
      dateTime: row.dateTime,
      ticketPrice: Number(row.ticketPrice.toString()),
      seatsAvailable: row.seatsAvailable,
    };
  }

  async findEventForFailureReason(
    eventId: string,
  ): Promise<{
    id: string;
    dateTime: Date;
    seatsAvailable: number;
    hasAssignedSeating: boolean;
  } | null> {
    return this.tx.event.findUnique({
      where: { id: eventId },
      select: { id: true, dateTime: true, seatsAvailable: true, hasAssignedSeating: true },
    });
  }

  async findUserEmail(userId: string): Promise<string | null> {
    const row = await this.tx.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    return row?.email ?? null;
  }

  async reserveAssignedSeats(
    eventId: string,
    seatIds: string[],
    now: Date,
  ): Promise<{ event: ReservedEventRow; claimedSeats: ClaimedSeatRow[] }> {
    const eventRow = await this.tx.event.findUnique({
      where: { id: eventId },
    });
    if (!eventRow) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
    }
    if (hasEventStarted(eventRow.dateTime, now)) {
      throw new ConflictError('EVENT_STARTED', 'Cannot book an event that has already started');
    }
    if (!eventRow.hasAssignedSeating) {
      throw new ValidationError('This event uses general admission rather than assigned seating');
    }

    const claimed = await this.tx.$queryRaw<ClaimedSeatRow[]>`
      UPDATE "event_seats" AS es
      SET "status" = 'BOOKED', "updatedAt" = NOW()
      FROM "event_seat_categories" AS esc
      WHERE es."categoryId" = esc."id"
        AND es."eventId" = ${eventId}::uuid
        AND es."status" = 'AVAILABLE'
        AND es."id" = ANY(${seatIds}::uuid[])
      RETURNING es."id", es."seatLabel", esc."name" AS "categoryName", esc."price"::float8 AS "price"
    `;

    if (claimed.length !== seatIds.length) {
      throw new ConflictError(
        'SEAT_UNAVAILABLE',
        'One or more selected seats are no longer available',
      );
    }

    const updatedEvents = await this.tx.$queryRaw<RawReservedEvent[]>`
      UPDATE "events"
      SET "seatsAvailable" = "seatsAvailable" - ${claimed.length}, "updatedAt" = NOW()
      WHERE "id" = ${eventId}::uuid
        AND "seatsAvailable" >= ${claimed.length}
      RETURNING "id", "code", "name", "venue", "organizerName", "category", "dateTime", "ticketPrice", "seatsAvailable"
    `;

    const reserved = updatedEvents[0];
    if (!reserved) {
      throw new ConflictError('SEAT_UNAVAILABLE', 'Insufficient available seats');
    }

    return {
      event: {
        id: reserved.id,
        code: reserved.code,
        name: reserved.name,
        venue: reserved.venue,
        organizerName: reserved.organizerName,
        category: ENUM_TO_CATEGORY[reserved.category],
        dateTime: reserved.dateTime,
        ticketPrice: Number(reserved.ticketPrice.toString()),
        seatsAvailable: reserved.seatsAvailable,
      },
      claimedSeats: claimed,
    };
  }

  async createBooking(input: {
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
    ticketCode: string;
    tickets: number;
    unitPrice: number;
    totalPrice: number;
    status: BookingStatusDto;
    bookedAt: Date;
    cancelledAt: Date | null;
    checkedInAt: Date | null;
    items?: BookingTicketDTO[];
  }> {
    const created = await this.tx.booking.create({
      data: {
        userId: input.userId,
        eventId: input.eventId,
        ticketCode: generateTicketCode(),
        tickets: input.tickets,
        unitPrice: input.unitPrice.toFixed(2),
        totalPrice: input.totalPrice.toFixed(2),
        status: 'CONFIRMED',
        bookedAt: input.bookedAt,
        ...(input.items && input.items.length > 0
          ? {
              items: {
                create: input.items.map((item) => ({
                  seatId: item.seatId,
                  seatLabel: item.seatLabel,
                  categoryName: item.categoryName,
                  unitPrice: item.unitPrice.toFixed(2),
                  attendeeName: item.attendeeName,
                  attendeeEmail: item.attendeeEmail,
                  attendeePhone: item.attendeePhone,
                })),
              },
            }
          : {}),
      },
      include: { items: true },
    });
    return {
      id: created.id,
      eventId: created.eventId,
      ticketCode: created.ticketCode,
      tickets: created.tickets,
      unitPrice: Number(created.unitPrice.toString()),
      totalPrice: Number(created.totalPrice.toString()),
      status: 'confirmed',
      bookedAt: created.bookedAt,
      cancelledAt: created.cancelledAt,
      checkedInAt: created.checkedInAt,
      items: created.items.map((item) => ({
        id: item.id,
        seatId: item.seatId,
        seatLabel: item.seatLabel,
        categoryName: item.categoryName,
        unitPrice: Number(item.unitPrice.toString()),
        attendeeName: item.attendeeName,
        attendeeEmail: item.attendeeEmail,
        attendeePhone: item.attendeePhone,
      })),
    };
  }

  async findBookingWithEvent(bookingId: string): Promise<PersistedBookingWithEvent | null> {
    const row = await this.tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true, items: true },
    });
    return row ? mapBookingWithEventRow(row) : null;
  }

  async markCancelledIfConfirmed(bookingId: string, cancelledAt: Date): Promise<number> {
    const updated = await this.tx.booking.updateMany({
      where: { id: bookingId, status: 'CONFIRMED' },
      data: { status: 'CANCELLED', cancelledAt },
    });
    return updated.count;
  }

  async addAvailableSeats(eventId: string, tickets: number): Promise<void> {
    await this.tx.event.update({
      where: { id: eventId },
      data: { seatsAvailable: { increment: tickets } },
    });
  }

  async releaseAssignedSeats(eventId: string, seatIds: string[]): Promise<void> {
    const updated = await this.tx.eventSeat.updateMany({
      where: {
        eventId,
        id: { in: seatIds },
        status: 'BOOKED',
      },
      data: { status: 'AVAILABLE' },
    });
    if (updated.count > 0) {
      await this.tx.event.update({
        where: { id: eventId },
        data: { seatsAvailable: { increment: updated.count } },
      });
    }
  }
}

/**
 * Wraps booking operations in a PostgreSQL transaction with generous wait timeout
 * so 100+ concurrent requests serialize cleanly behind row locks without P2028 errors.
 */
export class PrismaTransactionRunner implements TransactionRunner {
  constructor(private readonly prisma: PrismaClient) {}

  run<T>(fn: (tx: BookingTxRepository) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(
      (tx) => fn(new PrismaBookingTxRepository(tx)),
      {
        maxWait: 15_000,
        timeout: 10_000,
      },
    );
  }
}

/**
 * Read/check-in query repository for caller booking history, PDF passes, and QR validation.
 */
export class PrismaBookingQueryRepository implements BookingQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listByUser(userId: string): Promise<PersistedBookingWithEvent[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true, items: { orderBy: { createdAt: 'asc' } } },
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(mapBookingWithEventRow);
  }

  async findWithAttendeeById(bookingId: string): Promise<BookingWithAttendee | null> {
    const row = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        event: true,
        items: { orderBy: { createdAt: 'asc' } },
        user: { select: { name: true, email: true } },
      },
    });
    if (!row) return null;
    return {
      ...mapBookingWithEventRow(row),
      ticketCode: row.ticketCode,
      checkedInAt: row.checkedInAt,
      attendee: row.user,
    };
  }

  async findWithAttendeeByTicketCode(ticketCode: string): Promise<BookingWithAttendee | null> {
    const row = await this.prisma.booking.findUnique({
      where: { ticketCode },
      include: {
        event: true,
        items: { orderBy: { createdAt: 'asc' } },
        user: { select: { name: true, email: true } },
      },
    });
    if (!row) return null;
    return {
      ...mapBookingWithEventRow(row),
      ticketCode: row.ticketCode,
      checkedInAt: row.checkedInAt,
      attendee: row.user,
    };
  }

  async markCheckedIn(bookingId: string, checkedInAt: Date): Promise<number> {
    const updated = await this.prisma.booking.updateMany({
      where: {
        id: bookingId,
        status: 'CONFIRMED',
        checkedInAt: null,
      },
      data: { checkedInAt },
    });
    return updated.count;
  }
}
