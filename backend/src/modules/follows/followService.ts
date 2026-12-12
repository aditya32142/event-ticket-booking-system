import { NotFoundError } from '../../domain/errors.js';
import type { FollowRepository } from './followRepository.js';

export interface FollowSummaryDTO {
  eventIds: string[];
  organizers: string[];
}

/**
 * Coordinates event and organizer subscriptions for authenticated users.
 */
export class FollowService {
  constructor(private readonly repo: FollowRepository) {}

  getFollows(userId: string): Promise<FollowSummaryDTO> {
    return this.repo.getFollowsForUser(userId);
  }

  async followEvent(userId: string, eventId: string): Promise<FollowSummaryDTO> {
    const exists = await this.repo.eventExists(eventId);
    if (!exists) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
    }
    await this.repo.followEvent(userId, eventId);
    return this.repo.getFollowsForUser(userId);
  }

  async unfollowEvent(userId: string, eventId: string): Promise<FollowSummaryDTO> {
    const exists = await this.repo.eventExists(eventId);
    if (!exists) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
    }
    await this.repo.unfollowEvent(userId, eventId);
    return this.repo.getFollowsForUser(userId);
  }

  async followOrganizer(userId: string, organizerName: string): Promise<FollowSummaryDTO> {
    await this.repo.followOrganizer(userId, organizerName.trim());
    return this.repo.getFollowsForUser(userId);
  }

  async unfollowOrganizer(userId: string, organizerName: string): Promise<FollowSummaryDTO> {
    await this.repo.unfollowOrganizer(userId, organizerName.trim());
    return this.repo.getFollowsForUser(userId);
  }
}
