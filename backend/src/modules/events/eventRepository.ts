import { getPrismaErrorCode } from '../../db/prismaErrors.js';
import { ConflictError, NotFoundError } from '../../domain/errors.js';
import { Prisma, type Event, type PrismaClient } from '../../generated/prisma/client.js';
import { toCategoryEnum, toEventDto } from './eventMappers.js';
import type { CreateEventInput, SearchEventsQuery, UpdateEventInput } from './eventSchemas.js';
import type { EventDTO, EventRepository } from './eventService.js';

/**
 * Prisma-backed EventRepository mapping constraint violations to typed domain errors.
 */
export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateEventInput): Promise<EventDTO> {
    try {
      const created = await this.prisma.event.create({
        data: {
          code: input.code,
          name: input.name,
          venue: input.venue,
          organizerName: input.organizerName ?? 'Eventix Live',
          category: toCategoryEnum(input.category),
          dateTime: input.dateTime,
          ticketPrice: input.ticketPrice.toFixed(2),
          seatsAvailable: input.seatsAvailable,
          totalSeats: input.seatsAvailable,
        },
      });
      return toEventDto(created);
    } catch (err) {
      if (getPrismaErrorCode(err) === 'P2002') {
        throw new ConflictError('EVENT_CODE_TAKEN', `Event code '${input.code}' already exists`);
      }
      throw err;
    }
  }

  async listUpcoming(now: Date): Promise<EventDTO[]> {
    const events = await this.prisma.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: 'asc' },
    });
    return events.map(toEventDto);
  }

  async search(query: SearchEventsQuery, now: Date): Promise<EventDTO[]> {
    const conditions: Prisma.Sql[] = [];

    if (query.name) {
      // POSITION treats '%' and '_' as literal characters while staying case-insensitive (SRCH-13).
      conditions.push(Prisma.sql`POSITION(LOWER(${query.name}) IN LOWER("name")) > 0`);
    }
    if (query.venue) {
      conditions.push(Prisma.sql`POSITION(LOWER(${query.venue}) IN LOWER("venue")) > 0`);
    }
    if (query.category) {
      conditions.push(
        Prisma.sql`"category" = ${toCategoryEnum(query.category)}::"EventCategory"`,
      );
    }

    // Without date bounds, search only returns upcoming events; with bounds, all matches including past (Q-03).
    if (query.dateFrom || query.dateTo) {
      if (query.dateFrom) {
        conditions.push(Prisma.sql`"dateTime" >= ${query.dateFrom}`);
      }
      if (query.dateTo) {
        conditions.push(Prisma.sql`"dateTime" <= ${query.dateTo}`);
      }
    } else {
      conditions.push(Prisma.sql`"dateTime" > ${now}`);
    }

    if (query.minPrice !== undefined) {
      conditions.push(Prisma.sql`"ticketPrice" >= ${query.minPrice.toFixed(2)}::numeric`);
    }
    if (query.maxPrice !== undefined) {
      conditions.push(Prisma.sql`"ticketPrice" <= ${query.maxPrice.toFixed(2)}::numeric`);
    }

    const whereClause =
      conditions.length > 0 ? Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}` : Prisma.empty;

    const events = await this.prisma.$queryRaw<Event[]>`
      SELECT "id", "code", "name", "venue", "organizerName", "category", "dateTime", "ticketPrice", "seatsAvailable", "totalSeats", "createdAt", "updatedAt"
      FROM "events"
      ${whereClause}
      ORDER BY "dateTime" ASC
    `;
    return events.map(toEventDto);
  }

  async update(id: string, input: UpdateEventInput): Promise<EventDTO> {
    try {
      const updated = await this.prisma.event.update({
        where: { id },
        data: {
          code: input.code,
          name: input.name,
          venue: input.venue,
          ...(input.organizerName !== undefined ? { organizerName: input.organizerName } : {}),
          category: toCategoryEnum(input.category),
          dateTime: input.dateTime,
          ticketPrice: input.ticketPrice.toFixed(2),
        },
      });
      return toEventDto(updated);
    } catch (err) {
      const code = getPrismaErrorCode(err);
      if (code === 'P2025') {
        throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
      }
      if (code === 'P2002') {
        throw new ConflictError('EVENT_CODE_TAKEN', `Event code '${input.code}' already exists`);
      }
      throw err;
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await this.prisma.event.delete({ where: { id } });
    } catch (err) {
      const code = getPrismaErrorCode(err);
      if (code === 'P2025') {
        throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
      }
      if (code === 'P2003') {
        throw new ConflictError(
          'EVENT_HAS_BOOKINGS',
          'Cannot delete an event that has existing bookings',
        );
      }
      throw err;
    }
  }

  async addSeats(id: string, seats: number): Promise<EventDTO> {
    try {
      const updated = await this.prisma.event.update({
        where: { id },
        data: {
          seatsAvailable: { increment: seats },
          totalSeats: { increment: seats },
        },
      });
      return toEventDto(updated);
    } catch (err) {
      if (getPrismaErrorCode(err) === 'P2025') {
        throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
      }
      throw err;
    }
  }
}
