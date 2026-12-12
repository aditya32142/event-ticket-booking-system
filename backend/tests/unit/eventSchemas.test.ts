import { describe, expect, it } from 'vitest';
import { addSeatsSchema, createEventSchema } from '../../src/modules/events/eventSchemas.js';

const validPayload = {
  code: 'EV-100',
  name: 'Rock Night',
  venue: 'Main Arena',
  category: 'concert',
  dateTime: '2026-12-20T18:00:00Z',
  ticketPrice: 499.99,
  seatsAvailable: 100,
};

describe('Event validation schemas (EVT-06 to EVT-10)', () => {
  it('EVT-06: rejects blank or >150-char name and venue', () => {
    expect(createEventSchema.safeParse(validPayload).success).toBe(true);
    expect(createEventSchema.safeParse({ ...validPayload, name: '   ' }).success).toBe(false);
    expect(createEventSchema.safeParse({ ...validPayload, name: 'a'.repeat(151) }).success).toBe(
      false,
    );
    expect(createEventSchema.safeParse({ ...validPayload, venue: '   ' }).success).toBe(false);
    expect(createEventSchema.safeParse({ ...validPayload, venue: 'b'.repeat(151) }).success).toBe(
      false,
    );
  });

  it('EVT-07: rejects invalid prices and accepts 0 as a free event', () => {
    expect(createEventSchema.safeParse({ ...validPayload, ticketPrice: -1 }).success).toBe(false);
    expect(createEventSchema.safeParse({ ...validPayload, ticketPrice: 10.999 }).success).toBe(
      false,
    );
    expect(createEventSchema.safeParse({ ...validPayload, ticketPrice: 'abc' }).success).toBe(
      false,
    );
    expect(createEventSchema.safeParse({ ...validPayload, ticketPrice: 0 }).success).toBe(true);
  });

  it('EVT-08: rejects invalid seat counts and accepts 0', () => {
    expect(createEventSchema.safeParse({ ...validPayload, seatsAvailable: -1 }).success).toBe(
      false,
    );
    expect(createEventSchema.safeParse({ ...validPayload, seatsAvailable: 2.5 }).success).toBe(
      false,
    );
    expect(createEventSchema.safeParse({ ...validPayload, seatsAvailable: '10' }).success).toBe(
      false,
    );
    expect(createEventSchema.safeParse({ ...validPayload, seatsAvailable: 0 }).success).toBe(true);
  });

  it('EVT-09: rejects invalid category slug and accepts dynamic category slugs', () => {
    expect(createEventSchema.safeParse({ ...validPayload, category: 'invalid slug!' }).success).toBe(
      false,
    );
    expect(createEventSchema.safeParse({ ...validPayload, category: '' }).success).toBe(false);
    for (const category of ['concert', 'conference', 'sports', 'theatre', 'comedy']) {
      expect(createEventSchema.safeParse({ ...validPayload, category }).success).toBe(true);
    }
  });

  it('EVT-10: rejects ambiguous/non-ISO dates and accepts full ISO timestamp with offset', () => {
    expect(createEventSchema.safeParse({ ...validPayload, dateTime: 'tomorrow' }).success).toBe(
      false,
    );
    expect(createEventSchema.safeParse({ ...validPayload, dateTime: '2026-12-20' }).success).toBe(
      false,
    );
    expect(
      createEventSchema.safeParse({ ...validPayload, dateTime: '2026-12-20T18:00:00+05:30' })
        .success,
    ).toBe(true);
  });

  it('EVT-25: addSeatsSchema rejects seats above sanity bound (1000001)', () => {
    expect(addSeatsSchema.safeParse({ seats: 1_000_001 }).success).toBe(false);
    expect(addSeatsSchema.safeParse({ seats: 1_000_000 }).success).toBe(true);
  });
});
