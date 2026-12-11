import type { Clock } from '../../domain/clock.js';
import { ValidationError } from '../../domain/errors.js';
import type { CreateEventInput, SearchEventsQuery, UpdateEventInput } from './eventSchemas.js';

export type EventCategoryDto = 'concert' | 'conference' | 'sports' | 'theatre';

export interface EventDTO {
  id: string;
  code: string;
  name: string;
  venue: string;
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
  ) {}

  private assertFutureEventDate(dateTime: Date): void {
    if (dateTime.getTime() <= this.clock.now().getTime()) {
      throw new ValidationError('Event date and time must be in the future', [
        { field: 'dateTime', message: 'Event date and time must be in the future' },
      ]);
    }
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

  updateEvent(id: string, input: UpdateEventInput): Promise<EventDTO> {
    this.assertFutureEventDate(input.dateTime);
    return this.repo.update(id, input);
  }

  deleteEvent(id: string): Promise<void> {
    return this.repo.delete(id);
  }

  addSeats(id: string, seats: number): Promise<EventDTO> {
    return this.repo.addSeats(id, seats);
  }
}
