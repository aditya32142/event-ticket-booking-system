import type { Notification, PrismaClient } from '../../generated/prisma/client.js';

export type NotificationTypeDto = 'BOOKING_CONFIRMED' | 'BOOKING_CANCELLED' | 'EVENT_UPDATED';

export interface NotificationDTO {
  id: string;
  type: NotificationTypeDto;
  title: string;
  message: string;
  eventId: string | null;
  bookingId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface CreateNotificationData {
  userId: string;
  type: NotificationTypeDto;
  title: string;
  message: string;
  eventId?: string | null;
  bookingId?: string | null;
}

export interface NotificationRepository {
  listByUser(userId: string, limit?: number): Promise<Notification[]>;
  countUnreadByUser(userId: string): Promise<number>;
  findById(id: string): Promise<Notification | null>;
  markRead(id: string): Promise<Notification>;
  markAllRead(userId: string): Promise<void>;
  createMany(items: CreateNotificationData[]): Promise<void>;
  listAdminUserIds?(): Promise<string[]>;
}

export function toNotificationDto(row: Notification): NotificationDTO {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    message: row.message,
    eventId: row.eventId,
    bookingId: row.bookingId,
    isRead: row.isRead,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Prisma-backed notification store.
 */
export class PrismaNotificationRepository implements NotificationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listByUser(userId: string, limit = 30): Promise<Notification[]> {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
    });
  }

  async countUnreadByUser(userId: string): Promise<number> {
    return this.prisma.notification.count({
      where: { userId, isRead: false },
    });
  }

  async findById(id: string): Promise<Notification | null> {
    return this.prisma.notification.findUnique({ where: { id } });
  }

  async markRead(id: string): Promise<Notification> {
    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  async createMany(items: CreateNotificationData[]): Promise<void> {
    if (items.length === 0) return;
    await this.prisma.notification.createMany({
      data: items.map((item) => ({
        userId: item.userId,
        type: item.type,
        title: item.title,
        message: item.message,
        eventId: item.eventId ?? null,
        bookingId: item.bookingId ?? null,
      })),
    });
  }

  async listAdminUserIds(): Promise<string[]> {
    const admins = await this.prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { id: true },
    });
    return admins.map((a) => a.id);
  }
}
