import type { PrismaClient } from '../../generated/prisma/client.js';
import { NotFoundError } from '../../domain/errors.js';

export interface FollowSummaryDTO {
  eventIds: string[];
  organizers: string[];
}

export interface FollowRepository {
  getFollowsForUser(userId: string): Promise<{ eventIds: string[]; organizers: string[] }>;
  eventExists(eventId: string): Promise<boolean>;
  followEvent(userId: string, eventId: string): Promise<void>;
  unfollowEvent(userId: string, eventId: string): Promise<void>;
  followOrganizer(userId: string, organizerName: string): Promise<void>;
  unfollowOrganizer(userId: string, organizerName: string): Promise<void>;
  findNotificationRecipientsForEvent(eventId: string, organizerName: string): Promise<string[]>;
}

/**
 * Prisma-backed repository for following events and organizers.
 */
export class PrismaFollowRepository implements FollowRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getFollowsForUser(userId: string): Promise<FollowSummaryDTO> {
    const [events, organizers] = await Promise.all([
      this.prisma.eventFollow.findMany({
        where: { userId },
        select: { eventId: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.organizerFollow.findMany({
        where: { userId },
        select: { organizerName: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      eventIds: events.map((e) => e.eventId),
      organizers: organizers.map((o) => o.organizerName),
    };
  }

  async eventExists(eventId: string): Promise<boolean> {
    const found = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true },
    });
    return found !== null;
  }

  async followEvent(userId: string, eventId: string): Promise<void> {
    const exists = await this.eventExists(eventId);
    if (!exists) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
    }
    await this.prisma.eventFollow.upsert({
      where: { userId_eventId: { userId, eventId } },
      update: {},
      create: { userId, eventId },
    });
  }

  async unfollowEvent(userId: string, eventId: string): Promise<void> {
    await this.prisma.eventFollow.deleteMany({
      where: { userId, eventId },
    });
  }

  async followOrganizer(userId: string, organizerName: string): Promise<void> {
    await this.prisma.organizerFollow.upsert({
      where: { userId_organizerName: { userId, organizerName } },
      update: {},
      create: { userId, organizerName },
    });
  }

  async unfollowOrganizer(userId: string, organizerName: string): Promise<void> {
    await this.prisma.organizerFollow.deleteMany({
      where: { userId, organizerName },
    });
  }

  async findNotificationRecipientsForEvent(
    eventId: string,
    organizerName: string,
  ): Promise<string[]> {
    const [evFollows, orgFollows, booked] = await Promise.all([
      this.prisma.eventFollow.findMany({
        where: { eventId },
        select: { userId: true },
      }),
      this.prisma.organizerFollow.findMany({
        where: { organizerName },
        select: { userId: true },
      }),
      this.prisma.booking.findMany({
        where: { eventId, status: 'CONFIRMED' },
        select: { userId: true },
      }),
    ]);

    const ids = new Set<string>();
    for (const row of evFollows) ids.add(row.userId);
    for (const row of orgFollows) ids.add(row.userId);
    for (const row of booked) ids.add(row.userId);
    return [...ids];
  }
}
