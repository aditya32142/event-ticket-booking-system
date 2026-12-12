import type { Clock } from '../../domain/clock.js';
import { ValidationError } from '../../domain/errors.js';
import type { FollowRepository } from '../follows/followRepository.js';
import type { NotificationService } from '../notifications/notificationService.js';
import type { CreateEventInput, SearchEventsQuery, UpdateEventInput } from './eventSchemas.js';

export type EventCategoryDto = 'concert' | 'conference' | 'sports' | 'theatre';

export interface EventDTO {
  id: string;
  code: string;
  name: string;
  venue: string;
  organizerName?: string;
  category: EventCategoryDto;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  totalSeats: number;
}

export interface EventRepository {
  create(input: CreateEventInput): Promise<EventDTO>;
  listUpcoming(now: Date): Promise<EventDTO[]>;
  search(query: SearchEventsQuery, now: Date): Promise<EventDTO[]>;
  update(id: string, input: UpdateEventInput): Promise<EventDTO>;
  delete(id: string): Promise<void>;
  addSeats(id: string, seats: number): Promise<EventDTO>;
}

/**
 * Coordinates event lifecycle rules using an injected repository and Clock.
 */
export class EventService {
  constructor(
    private readonly repo: EventRepository,
    private readonly clock: Clock,
    private readonly options: {
      follows?: FollowRepository;
      notifications?: NotificationService;
    } = {},
  ) {}

  private assertFutureEventDate(dateTime: Date): void {
    if (dateTime.getTime() <= this.clock.now().getTime()) {
      throw new ValidationError('Event date and time must be in the future', [
        { field: 'dateTime', message: 'Event date and time must be in the future' },
      ]);
    }
  }

  private async notifySubscribers(event: EventDTO, title: string, message: string): Promise<void> {
    if (!this.options.follows || !this.options.notifications) return;
    const recipientIds = await this.options.follows.findNotificationRecipientsForEvent(
      event.id,
      event.organizerName ?? 'Eventix Live',
    );
    if (recipientIds.length === 0) return;

    await this.options.notifications.dispatch(
      recipientIds.map((userId) => ({
        userId,
        type: 'EVENT_UPDATED',
        title,
        message,
        eventId: event.id,
      })),
    );
  }

  createEvent(input: CreateEventInput): Promise<EventDTO> {
    this.assertFutureEventDate(input.dateTime);
    return this.repo.create(input);
  }

  listUpcoming(): Promise<EventDTO[]> {
    return this.repo.listUpcoming(this.clock.now());
  }

  searchEvents(query: SearchEventsQuery): Promise<EventDTO[]> {
    return this.repo.search(query, this.clock.now());
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventDTO> {
    this.assertFutureEventDate(input.dateTime);
    const updated = await this.repo.update(id, input);
    await this.notifySubscribers(
      updated,
      `Event updated: ${updated.name}`,
      `${updated.name} at ${updated.venue} schedule/details were updated by the organizer.`,
    );
    return updated;
  }

  deleteEvent(id: string): Promise<void> {
    return this.repo.delete(id);
  }

  async addSeats(id: string, seats: number): Promise<EventDTO> {
    const updated = await this.repo.addSeats(id, seats);
    await this.notifySubscribers(
      updated,
      `More seats added: ${updated.name}`,
      `${seats} new seat${seats === 1 ? '' : 's'} added for ${updated.name} (${updated.seatsAvailable} now available).`,
    );
    return updated;
  }
}
