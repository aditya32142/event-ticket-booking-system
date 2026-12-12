import type { Request, Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedUser } from '../../middleware/auth.js';
import type { FollowService } from './followService.js';

export const organizerFollowSchema = z
  .object({
    organizerName: z
      .string({ required_error: 'Organizer name is required' })
      .trim()
      .min(1, 'Organizer name must not be blank')
      .max(120, 'Organizer name must be at most 120 characters'),
  })
  .strict();

/**
 * HTTP controller for following events and organizers.
 */
export class FollowController {
  constructor(private readonly followService: FollowService) {}

  listMine = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    const result = await this.followService.getFollows(user.id);
    res.status(200).json({ data: result });
  };

  followEvent = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    const { id } = res.locals.params as { id: string };
    const result = await this.followService.followEvent(user.id, id);
    res.status(200).json({ data: result });
  };

  unfollowEvent = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    const { id } = res.locals.params as { id: string };
    const result = await this.followService.unfollowEvent(user.id, id);
    res.status(200).json({ data: result });
  };

  followOrganizer = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    const { organizerName } = res.locals.body as { organizerName: string };
    const result = await this.followService.followOrganizer(user.id, organizerName);
    res.status(200).json({ data: result });
  };

  unfollowOrganizer = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    const { organizerName } = res.locals.body as { organizerName: string };
    const result = await this.followService.unfollowOrganizer(user.id, organizerName);
    res.status(200).json({ data: result });
  };
}
