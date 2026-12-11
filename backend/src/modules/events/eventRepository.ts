import { getPrismaErrorCode } from '../../db/prismaErrors.js';
import { ConflictError, NotFoundError } from '../../domain/errors.js';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { toCategoryEnum, toEventDto } from './eventMappers.js';
import type { CreateEventInput, UpdateEventInput } from './eventSchemas.js';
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

  async update(id: string, input: UpdateEventInput): Promise<EventDTO> {
    try {
      const updated = await this.prisma.event.update({
        where: { id },
        data: {
          code: input.code,
          name: input.name,
          venue: input.venue,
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
