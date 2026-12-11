import type { Clock } from '../../domain/clock.js';
import type { CreateEventInput } from './eventSchemas.js';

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
}

/**
 * Coordinates event creation and upcoming listing rules using an injected Clock.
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
}
