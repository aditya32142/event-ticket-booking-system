import { ForbiddenError, NotFoundError } from '../../domain/errors.js';
import {
  toNotificationDto,
  type CreateNotificationData,
  type NotificationDTO,
  type NotificationRepository,
} from './notificationRepository.js';

export interface NotificationListResponse {
  notifications: NotificationDTO[];
  unreadCount: number;
}

/**
 * Manages user notifications for bookings, cancellations, and followed events.
 */
export class NotificationService {
  constructor(private readonly repo: NotificationRepository) {}

  async listForUser(userId: string): Promise<NotificationListResponse> {
    const [rows, unreadCount] = await Promise.all([
      this.repo.listByUser(userId),
      this.repo.countUnreadByUser(userId),
    ]);
    return {
      notifications: rows.map(toNotificationDto),
      unreadCount,
    };
  }

  async markRead(userId: string, notificationId: string): Promise<NotificationDTO> {
    const existing = await this.repo.findById(notificationId);
    if (!existing) {
      throw new NotFoundError('NOTIFICATION_NOT_FOUND', 'Notification not found');
    }
    if (existing.userId !== userId) {
      throw new ForbiddenError('You can only update your own notifications');
    }
    const updated = await this.repo.markRead(notificationId);
    return toNotificationDto(updated);
  }

  async markAllRead(userId: string): Promise<void> {
    await this.repo.markAllRead(userId);
  }

  async dispatch(items: CreateNotificationData[]): Promise<void> {
    await this.repo.createMany(items);
  }

  async notifyAdmins(item: Omit<CreateNotificationData, 'userId'>): Promise<void> {
    if (!this.repo.listAdminUserIds) return;
    const adminIds = await this.repo.listAdminUserIds();
    if (adminIds.length === 0) return;
    await this.repo.createMany(
      adminIds.map((userId) => ({
        ...item,
        userId,
      })),
    );
  }
}
