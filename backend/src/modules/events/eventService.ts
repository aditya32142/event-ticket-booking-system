import type { Clock } from '../../domain/clock.js';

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
  listUpcoming(now: Date): Promise<EventDTO[]>;
}

/**
 * EventService stub; throws until GREEN implementation.
 */
export class EventService {
  constructor(
    private readonly _repo: EventRepository,
    private readonly _clock: Clock,
  ) {}

  listUpcoming(): Promise<EventDTO[]> {
    return Promise.reject(new Error('EventService.listUpcoming not implemented'));
  }
}
