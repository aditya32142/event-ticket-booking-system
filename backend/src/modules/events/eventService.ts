import type { Clock } from '../../domain/clock.js';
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

  createEvent(input: CreateEventInput): Promise<EventDTO> {
    return this.repo.create(input);
  }

  listUpcoming(): Promise<EventDTO[]> {
    return this.repo.listUpcoming(this.clock.now());
  }

  searchEvents(query: SearchEventsQuery): Promise<EventDTO[]> {
    return this.repo.search(query, this.clock.now());
  }

  updateEvent(id: string, input: UpdateEventInput): Promise<EventDTO> {
    return this.repo.update(id, input);
  }

  deleteEvent(id: string): Promise<void> {
    return this.repo.delete(id);
  }

  addSeats(id: string, seats: number): Promise<EventDTO> {
    return this.repo.addSeats(id, seats);
  }
}
