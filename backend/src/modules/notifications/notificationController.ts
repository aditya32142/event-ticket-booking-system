import type { Request, Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedUser } from '../../middleware/auth.js';
import type { NotificationService } from './notificationService.js';

export const notificationIdParamSchema = z.object({
  id: z.string().uuid('Notification ID must be a valid UUID'),
});

/**
 * HTTP controller for /api/notifications endpoints.
 */
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  listMine = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    const result = await this.notificationService.listForUser(user.id);
    res.status(200).json({ data: result });
  };

  markRead = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    const { id } = res.locals.params as { id: string };
    const updated = await this.notificationService.markRead(user.id, id);
    res.status(200).json({ data: updated });
  };

  markAllRead = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    await this.notificationService.markAllRead(user.id);
    res.status(200).json({ data: { unreadCount: 0 } });
  };
}
