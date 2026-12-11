import { describe, expect, it } from 'vitest';
import { EventService, type EventDTO, type EventRepository } from '../../src/modules/events/eventService.js';

describe('EventService (EVT-14)', () => {
  it('EVT-14: excludes events starting at exact now and includes events starting 1s later', async () => {
    const frozenNow = new Date('2026-12-20T10:00:00.000Z');
    const allEvents: EventDTO[] = [
      {
        id: 'e-at-now',
        code: 'EV-NOW',
        name: 'Starting Now',
        venue: 'Hall A',
        category: 'concert',
        dateTime: '2026-12-20T10:00:00.000Z',
        ticketPrice: 100,
        seatsAvailable: 10,
        totalSeats: 10,
      },
      {
        id: 'e-one-sec-later',
        code: 'EV-NEXT',
        name: 'Starting Next Second',
        venue: 'Hall B',
        category: 'concert',
        dateTime: '2026-12-20T10:00:01.000Z',
        ticketPrice: 100,
        seatsAvailable: 10,
        totalSeats: 10,
      },
    ];

    const fakeRepo: EventRepository = {
      create: () => Promise.reject(new Error('not used')),
      listUpcoming: (now) =>
        Promise.resolve(allEvents.filter((e) => new Date(e.dateTime).getTime() > now.getTime())),
      search: () => Promise.reject(new Error('not used')),
      update: () => Promise.reject(new Error('not used')),
      delete: () => Promise.reject(new Error('not used')),
      addSeats: () => Promise.reject(new Error('not used')),
    };

    const service = new EventService(fakeRepo, { now: () => frozenNow });
    const upcoming = await service.listUpcoming();

    expect(upcoming.map((e) => e.id)).toEqual(['e-one-sec-later']);
  });
});
