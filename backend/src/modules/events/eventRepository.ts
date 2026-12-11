import { getPrismaErrorCode } from '../../db/prismaErrors.js';
import { ConflictError } from '../../domain/errors.js';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { toCategoryEnum, toEventDto } from './eventMappers.js';
import type { CreateEventInput } from './eventSchemas.js';
import type { EventDTO, EventRepository } from './eventService.js';

/**
 * Prisma-backed EventRepository mapping unique event code violations to ConflictError('EVENT_CODE_TAKEN').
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
}
