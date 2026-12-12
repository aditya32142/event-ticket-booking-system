import { getPrismaErrorCode } from '../../db/prismaErrors.js';
import { ConflictError, NotFoundError, ValidationError } from '../../domain/errors.js';
import { Prisma, type Event, type PrismaClient } from '../../generated/prisma/client.js';
import { toCategoryEnum, toEventDto } from './eventMappers.js';
import { planDynamicSeatAdjustment } from './seatCapacityHelper.js';
import type {
  ConfigureSeatLayoutInput,
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
  UpdateSeatsStatusInput,
} from './eventSchemas.js';
import type {
  EventDTO,
  EventRepository,
  EventSeatDTO,
  EventSeatsPayloadDTO,
  SeatStatusDto,
  SeatTierSummaryDTO,
} from './eventService.js';

const SEAT_STATUS_TO_DTO = {
  AVAILABLE: 'available',
  BOOKED: 'booked',
  BLOCKED: 'blocked',
} as const satisfies Record<'AVAILABLE' | 'BOOKED' | 'BLOCKED', SeatStatusDto>;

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
          imageUrl: input.imageUrl ?? null,
        },
      });
      return toEventDto(created);
    } catch (err) {
      const code = getPrismaErrorCode(err);
      if (code === 'P2002') {
        throw new ConflictError('EVENT_CODE_TAKEN', `Event code '${input.code}' already exists`);
      }
      if (code === 'P2003') {
        throw new ValidationError(`Category '${input.category}' does not exist`, [
          { field: 'category', message: 'Selected category does not exist' },
        ]);
      }
      throw err;
    }
  }

  async listUpcoming(now: Date): Promise<EventDTO[]> {
    const events = await this.prisma.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: 'asc' },
    });
    const tierMap = await this.loadSeatTiersForEvents(events.map((e) => e.id));
    return events.map((e) => toEventDto(e, tierMap.get(e.id) ?? []));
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
        Prisma.sql`"category" = ${query.category.trim().toLowerCase()}`,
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
      SELECT "id", "code", "name", "venue", "organizerName", "category", "dateTime", "ticketPrice", "seatsAvailable", "totalSeats", "hasAssignedSeating", "imageUrl", "createdAt", "updatedAt"
      FROM "events"
      ${whereClause}
      ORDER BY "dateTime" ASC
    `;
    const tierMap = await this.loadSeatTiersForEvents(events.map((e) => e.id));
    return events.map((e) => toEventDto(e, tierMap.get(e.id) ?? []));
  }

  async update(id: string, input: UpdateEventInput): Promise<EventDTO> {
    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const existing = await tx.event.findUnique({ where: { id } });
        if (!existing) {
          throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
        }

        let capacityUpdate: { totalSeats: number; seatsAvailable: number } | undefined;
        if (input.totalSeats !== undefined && input.totalSeats !== existing.totalSeats) {
          if (existing.hasAssignedSeating) {
            let categories = await tx.eventSeatCategory.findMany({
              where: { eventId: id },
              orderBy: [{ sortOrder: 'asc' }, { price: 'asc' }],
              select: { id: true, name: true },
            });
            if (categories.length === 0) {
              const createdCat = await tx.eventSeatCategory.create({
                data: {
                  eventId: id,
                  name: 'Regular',
                  price: input.ticketPrice.toFixed(2),
                  color: '#64748b',
                  sortOrder: 0,
                },
                select: { id: true, name: true },
              });
              categories = [createdCat];
            }

            const existingSeats = await tx.eventSeat.findMany({
              where: { eventId: id },
              select: {
                id: true,
                categoryId: true,
                rowLabel: true,
                seatNumber: true,
                seatLabel: true,
                status: true,
              },
            });

            const plan = planDynamicSeatAdjustment(existingSeats, categories, input.totalSeats);
            if (plan.seatsToDelete.length > 0) {
              await tx.eventSeat.deleteMany({
                where: { eventId: id, id: { in: plan.seatsToDelete } },
              });
            }
            if (plan.seatsToCreate.length > 0) {
              await tx.eventSeat.createMany({
                data: plan.seatsToCreate.map((s) => ({
                  eventId: id,
                  categoryId: s.categoryId,
                  rowLabel: s.rowLabel,
                  seatNumber: s.seatNumber,
                  seatLabel: s.seatLabel,
                  status: s.status,
                })),
              });
            }

            const availableCount = await tx.eventSeat.count({
              where: { eventId: id, status: 'AVAILABLE' },
            });
            capacityUpdate = {
              totalSeats: input.totalSeats,
              seatsAvailable: availableCount,
            };
          } else {
            const bookedCount = existing.totalSeats - existing.seatsAvailable;
            if (input.totalSeats < bookedCount) {
              throw new ConflictError(
                'CAPACITY_BELOW_BOOKED',
                `Seat capacity cannot be less than already booked seats (${bookedCount})`,
              );
            }
            capacityUpdate = {
              totalSeats: input.totalSeats,
              seatsAvailable: input.totalSeats - bookedCount,
            };
          }
        }

        return tx.event.update({
          where: { id },
          data: {
            code: input.code,
            name: input.name,
            venue: input.venue,
            ...(input.organizerName !== undefined ? { organizerName: input.organizerName } : {}),
            category: toCategoryEnum(input.category),
            dateTime: input.dateTime,
            ticketPrice: input.ticketPrice.toFixed(2),
            ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
            ...(capacityUpdate ?? {}),
          },
        });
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
      if (code === 'P2003') {
        throw new ValidationError(`Category '${input.category}' does not exist`, [
          { field: 'category', message: 'Selected category does not exist' },
        ]);
      }
      throw err;
    }
  }

  async delete(id: string, options?: { confirmCancelledCleanup?: boolean }): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.event.findUnique({ where: { id }, select: { id: true } });
      if (!existing) {
        throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
      }

      const confirmedCount = await tx.booking.count({
        where: { eventId: id, status: 'CONFIRMED' },
      });
      if (confirmedCount > 0) {
        throw new ConflictError(
          'EVENT_HAS_BOOKINGS',
          'Cannot delete an event that has confirmed bookings',
        );
      }

      const cancelledBookings = await tx.booking.findMany({
        where: { eventId: id, status: 'CANCELLED' },
        select: { id: true },
      });

      if (cancelledBookings.length > 0 && !options?.confirmCancelledCleanup) {
        throw new ConflictError(
          'EVENT_HAS_CANCELLED_BOOKINGS',
          `This event has ${cancelledBookings.length} cancelled booking record${cancelledBookings.length === 1 ? '' : 's'}. Confirm permanent removal of cancelled history to delete this event.`,
        );
      }

      if (cancelledBookings.length > 0) {
        const cancelledIds = cancelledBookings.map((b) => b.id);
        await tx.bookingTicket.deleteMany({
          where: { bookingId: { in: cancelledIds } },
        });
        await tx.booking.deleteMany({
          where: { id: { in: cancelledIds } },
        });
      }

      try {
        await tx.event.delete({ where: { id } });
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
    });
  }

  async addSeats(id: string, seats: number): Promise<EventDTO> {
    try {
      const existing = await this.prisma.event.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
      }
      if (existing.hasAssignedSeating) {
        throw new ConflictError(
          'ASSIGNED_SEATING_EVENT',
          'Use Manage Seats to add or unblock seats on assigned-seating events',
        );
      }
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

  private async loadSeatTiersForEvents(
    eventIds: string[],
  ): Promise<Map<string, SeatTierSummaryDTO[]>> {
    const map = new Map<string, SeatTierSummaryDTO[]>();
    if (eventIds.length === 0) return map;

    const [categories, seats] = await Promise.all([
      this.prisma.eventSeatCategory.findMany({
        where: { eventId: { in: eventIds } },
        orderBy: [{ sortOrder: 'asc' }, { price: 'asc' }],
      }),
      this.prisma.eventSeat.findMany({
        where: { eventId: { in: eventIds } },
        select: { eventId: true, categoryId: true, status: true },
      }),
    ]);

    const counts = new Map<string, { available: number; total: number }>();
    for (const s of seats) {
      const key = `${s.eventId}:${s.categoryId}`;
      const cur = counts.get(key) ?? { available: 0, total: 0 };
      cur.total += 1;
      if (s.status === 'AVAILABLE') cur.available += 1;
      counts.set(key, cur);
    }

    for (const cat of categories) {
      const c = counts.get(`${cat.eventId}:${cat.id}`) ?? { available: 0, total: 0 };
      const list = map.get(cat.eventId) ?? [];
      list.push({
        id: cat.id,
        name: cat.name,
        price: Number(cat.price.toString()),
        color: cat.color,
        availableCount: c.available,
        totalCount: c.total,
      });
      map.set(cat.eventId, list);
    }

    return map;
  }

  async getSeats(eventId: string): Promise<EventSeatsPayloadDTO> {
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
    }

    const [categories, seatRows] = await Promise.all([
      this.prisma.eventSeatCategory.findMany({
        where: { eventId },
        orderBy: [{ sortOrder: 'asc' }, { price: 'asc' }],
      }),
      this.prisma.eventSeat.findMany({
        where: { eventId },
        include: { category: true },
        orderBy: [{ rowLabel: 'asc' }, { seatNumber: 'asc' }],
      }),
    ]);

    const tierCounts = new Map<string, { available: number; total: number }>();
    const seats: EventSeatDTO[] = seatRows.map((s) => {
      const cur = tierCounts.get(s.categoryId) ?? { available: 0, total: 0 };
      cur.total += 1;
      if (s.status === 'AVAILABLE') cur.available += 1;
      tierCounts.set(s.categoryId, cur);

      return {
        id: s.id,
        categoryId: s.categoryId,
        categoryName: s.category.name,
        price: Number(s.category.price.toString()),
        color: s.category.color,
        rowLabel: s.rowLabel,
        seatNumber: s.seatNumber,
        seatLabel: s.seatLabel,
        status: SEAT_STATUS_TO_DTO[s.status],
      };
    });

    const tierSummaries: SeatTierSummaryDTO[] = categories.map((cat) => {
      const c = tierCounts.get(cat.id) ?? { available: 0, total: 0 };
      return {
        id: cat.id,
        name: cat.name,
        price: Number(cat.price.toString()),
        color: cat.color,
        availableCount: c.available,
        totalCount: c.total,
      };
    });

    return {
      event: toEventDto(event, tierSummaries),
      categories: tierSummaries,
      seats,
    };
  }

  async configureSeatLayout(
    eventId: string,
    input: ConfigureSeatLayoutInput,
  ): Promise<EventSeatsPayloadDTO> {
    await this.prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
      }

      const bookedCount = await tx.eventSeat.count({
        where: { eventId, status: 'BOOKED' },
      });
      if (bookedCount > 0) {
        throw new ConflictError(
          'EVENT_HAS_BOOKED_SEATS',
          'Cannot replace seat layout after seats have been booked. Block or unblock individual seats instead.',
        );
      }

      const existingBlocked = await tx.eventSeat.findMany({
        where: { eventId, status: 'BLOCKED' },
        select: { seatLabel: true },
      });
      const blockedLabels = new Set(existingBlocked.map((s) => s.seatLabel));

      await tx.eventSeat.deleteMany({ where: { eventId } });
      await tx.eventSeatCategory.deleteMany({ where: { eventId } });

      let totalSeats = 0;
      let availableSeats = 0;
      let minPrice = Number.POSITIVE_INFINITY;

      for (let i = 0; i < input.categories.length; i += 1) {
        const cat = input.categories[i]!;
        minPrice = Math.min(minPrice, cat.price);
        const createdCategory = await tx.eventSeatCategory.create({
          data: {
            eventId,
            name: cat.name,
            price: cat.price.toFixed(2),
            color: cat.color,
            sortOrder: i,
          },
        });

        const seatsToCreate: Array<{
          eventId: string;
          categoryId: string;
          rowLabel: string;
          seatNumber: number;
          seatLabel: string;
          status: 'AVAILABLE' | 'BLOCKED';
        }> = [];

        for (const rawRow of cat.rows) {
          const rowLabel = rawRow.trim().toUpperCase();
          for (let num = 1; num <= cat.seatsPerRow; num += 1) {
            const seatLabel = `${rowLabel}${num}`;
            const status = blockedLabels.has(seatLabel) ? 'BLOCKED' : 'AVAILABLE';
            seatsToCreate.push({
              eventId,
              categoryId: createdCategory.id,
              rowLabel,
              seatNumber: num,
              seatLabel,
              status,
            });
            totalSeats += 1;
            if (status === 'AVAILABLE') availableSeats += 1;
          }
        }

        if (seatsToCreate.length > 0) {
          await tx.eventSeat.createMany({ data: seatsToCreate });
        }
      }

      await tx.event.update({
        where: { id: eventId },
        data: {
          hasAssignedSeating: true,
          seatsAvailable: availableSeats,
          totalSeats,
          ticketPrice: Number.isFinite(minPrice) ? minPrice.toFixed(2) : event.ticketPrice,
        },
      });
    });

    return this.getSeats(eventId);
  }

  async updateSeatsStatus(
    eventId: string,
    input: UpdateSeatsStatusInput,
  ): Promise<EventSeatsPayloadDTO> {
    await this.prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
      }

      const uniqueSeatIds = [...new Set(input.seatIds)];
      const targets = await tx.eventSeat.findMany({
        where: { eventId, id: { in: uniqueSeatIds } },
        select: { id: true, status: true },
      });

      if (targets.length !== uniqueSeatIds.length) {
        throw new NotFoundError('SEAT_NOT_FOUND', 'One or more seats do not belong to this event');
      }

      if (targets.some((s) => s.status === 'BOOKED')) {
        throw new ConflictError(
          'SEAT_ALREADY_BOOKED',
          'Booked seats cannot be blocked or modified directly',
        );
      }

      await tx.eventSeat.updateMany({
        where: { eventId, id: { in: uniqueSeatIds } },
        data: { status: input.status === 'blocked' ? 'BLOCKED' : 'AVAILABLE' },
      });

      const availableCount = await tx.eventSeat.count({
        where: { eventId, status: 'AVAILABLE' },
      });

      await tx.event.update({
        where: { id: eventId },
        data: { seatsAvailable: availableCount },
      });
    });

    return this.getSeats(eventId);
  }
}
