import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { truncateAllTables } from '../helpers/testDb.js';
import { createTestHarness } from '../helpers/testApp.js';
import { createTokenService } from '../../src/services/tokenService.js';

const { env, db, app } = createTestHarness();
const tokenService = createTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
const adminToken = tokenService.sign({ sub: randomUUID(), role: 'admin' });
const userToken = tokenService.sign({ sub: randomUUID(), role: 'user' });

function daysFromNowIso(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

async function seedEvent(overrides: {
  code: string;
  name: string;
  venue: string;
  category: 'concert' | 'conference' | 'sports' | 'theatre';
  dateTime: string;
  ticketPrice: number;
  seatsAvailable?: number;
}) {
  await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      seatsAvailable: 20,
      ...overrides,
    });
}

describe('Events Search API (SRCH-01 to SRCH-15)', () => {
  beforeEach(async () => {
    await truncateAllTables(db.pool);
  });

  afterAll(async () => {
    await db.disconnect();
  });

  it('SRCH-01 to SRCH-03 & SRCH-08: filters by name, venue, category, and AND combination', async () => {
    await seedEvent({
      code: 'EV-ROCK',
      name: 'Rock Night',
      venue: 'Metro Arena',
      category: 'concert',
      dateTime: daysFromNowIso(3),
      ticketPrice: 80,
    });
    await seedEvent({
      code: 'EV-JAZZ',
      name: 'Jazz Eve',
      venue: 'City Club',
      category: 'concert',
      dateTime: daysFromNowIso(4),
      ticketPrice: 150,
    });
    await seedEvent({
      code: 'EV-SPORT',
      name: 'Rock Derby',
      venue: 'Grand Arena',
      category: 'sports',
      dateTime: daysFromNowIso(5),
      ticketPrice: 50,
    });

    const byName = await request(app)
      .get('/api/events/search')
      .query({ name: 'rock' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byName.status).toBe(200);
    expect((byName.body.data as Array<{ code: string }>).map((e) => e.code)).toEqual([
      'EV-ROCK',
      'EV-SPORT',
    ]);

    const byVenue = await request(app)
      .get('/api/events/search')
      .query({ venue: 'arena' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byVenue.status).toBe(200);
    expect((byVenue.body.data as Array<{ code: string }>).map((e) => e.code)).toEqual([
      'EV-ROCK',
      'EV-SPORT',
    ]);

    const byCat = await request(app)
      .get('/api/events/search')
      .query({ category: 'sports' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byCat.status).toBe(200);
    expect((byCat.body.data as Array<{ code: string }>).map((e) => e.code)).toEqual(['EV-SPORT']);

    const combined = await request(app)
      .get('/api/events/search')
      .query({ category: 'concert', maxPrice: '100', name: 'rock' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(combined.status).toBe(200);
    expect((combined.body.data as Array<{ code: string }>).map((e) => e.code)).toEqual(['EV-ROCK']);
  });

  it('SRCH-04 & SRCH-05: inclusive and one-sided date range filters', async () => {
    const t1 = daysFromNowIso(2);
    const t2 = daysFromNowIso(5);
    const t3 = daysFromNowIso(10);

    await seedEvent({
      code: 'D-1',
      name: 'First',
      venue: 'V1',
      category: 'concert',
      dateTime: t1,
      ticketPrice: 50,
    });
    await seedEvent({
      code: 'D-2',
      name: 'Second',
      venue: 'V2',
      category: 'concert',
      dateTime: t2,
      ticketPrice: 50,
    });
    await seedEvent({
      code: 'D-3',
      name: 'Third',
      venue: 'V3',
      category: 'concert',
      dateTime: t3,
      ticketPrice: 50,
    });

    const bounded = await request(app)
      .get('/api/events/search')
      .query({ dateFrom: t1, dateTo: t2 })
      .set('Authorization', `Bearer ${userToken}`);
    expect(bounded.status).toBe(200);
    expect((bounded.body.data as Array<{ code: string }>).map((e) => e.code)).toEqual([
      'D-1',
      'D-2',
    ]);

    const onlyFrom = await request(app)
      .get('/api/events/search')
      .query({ dateFrom: t2 })
      .set('Authorization', `Bearer ${userToken}`);
    expect((onlyFrom.body.data as Array<{ code: string }>).map((e) => e.code)).toEqual([
      'D-2',
      'D-3',
    ]);

    const onlyTo = await request(app)
      .get('/api/events/search')
      .query({ dateTo: t2 })
      .set('Authorization', `Bearer ${userToken}`);
    expect((onlyTo.body.data as Array<{ code: string }>).map((e) => e.code)).toEqual(['D-1', 'D-2']);
  });

  it('SRCH-06 & SRCH-07: inclusive and one-sided price range filters', async () => {
    await seedEvent({
      code: 'P-50',
      name: 'Cheap',
      venue: 'V',
      category: 'theatre',
      dateTime: daysFromNowIso(2),
      ticketPrice: 50,
    });
    await seedEvent({
      code: 'P-100',
      name: 'Mid',
      venue: 'V',
      category: 'theatre',
      dateTime: daysFromNowIso(3),
      ticketPrice: 100,
    });
    await seedEvent({
      code: 'P-200',
      name: 'High',
      venue: 'V',
      category: 'theatre',
      dateTime: daysFromNowIso(4),
      ticketPrice: 200,
    });

    const bounded = await request(app)
      .get('/api/events/search')
      .query({ minPrice: '100', maxPrice: '200' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(bounded.status).toBe(200);
    expect((bounded.body.data as Array<{ code: string }>).map((e) => e.code)).toEqual([
      'P-100',
      'P-200',
    ]);

    const onlyMin = await request(app)
      .get('/api/events/search')
      .query({ minPrice: '100' })
      .set('Authorization', `Bearer ${userToken}`);
    expect((onlyMin.body.data as Array<{ code: string }>).map((e) => e.code)).toEqual([
      'P-100',
      'P-200',
    ]);

    const onlyMax = await request(app)
      .get('/api/events/search')
      .query({ maxPrice: '100' })
      .set('Authorization', `Bearer ${userToken}`);
    expect((onlyMax.body.data as Array<{ code: string }>).map((e) => e.code)).toEqual([
      'P-50',
      'P-100',
    ]);
  });

  it('SRCH-09, SRCH-10 & SRCH-12: no filters excludes past; past date range returns past; no match returns empty', async () => {
    const pastTime = daysFromNowIso(-2);
    await seedEvent({
      code: 'E-OPEN',
      name: 'Future Show',
      venue: 'V',
      category: 'concert',
      dateTime: daysFromNowIso(3),
      ticketPrice: 100,
    });
    await db.prisma.event.create({
      data: {
        code: 'E-PAST',
        name: 'Past Show',
        venue: 'V',
        category: 'CONCERT',
        dateTime: new Date(pastTime),
        ticketPrice: '100.00',
        seatsAvailable: 10,
        totalSeats: 10,
      },
    });

    const noFilters = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${userToken}`);
    expect(noFilters.status).toBe(200);
    expect((noFilters.body.data as Array<{ code: string }>).map((e) => e.code)).toEqual(['E-OPEN']);

    const pastRange = await request(app)
      .get('/api/events/search')
      .query({ dateFrom: daysFromNowIso(-3), dateTo: daysFromNowIso(-1) })
      .set('Authorization', `Bearer ${userToken}`);
    expect(pastRange.status).toBe(200);
    expect((pastRange.body.data as Array<{ code: string }>).map((e) => e.code)).toEqual(['E-PAST']);

    const noMatch = await request(app)
      .get('/api/events/search')
      .query({ name: 'zzz' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(noMatch.status).toBe(200);
    expect(noMatch.body).toEqual({ data: [] });
  });

  it('SRCH-11: rejects invalid search query parameters with 400 VALIDATION_ERROR', async () => {
    const invalidQueries = [
      { minPrice: '10', maxPrice: '5' },
      { dateFrom: daysFromNowIso(5), dateTo: daysFromNowIso(2) },
      { minPrice: 'abc' },
      { category: 'invalid slug!' },
      { unknownParam: '123' },
    ];

    for (const q of invalidQueries) {
      const res = await request(app)
        .get('/api/events/search')
        .query(q)
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status, JSON.stringify(q)).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('SRCH-13 & SRCH-14: treats % literally and handles SQL injection-shaped input safely', async () => {
    await seedEvent({
      code: 'EV-PCT',
      name: '100% Fun',
      venue: 'Hall',
      category: 'concert',
      dateTime: daysFromNowIso(2),
      ticketPrice: 50,
    });
    await seedEvent({
      code: 'EV-OTHER',
      name: 'Regular Show',
      venue: 'Hall',
      category: 'concert',
      dateTime: daysFromNowIso(3),
      ticketPrice: 50,
    });

    const pctRes = await request(app)
      .get('/api/events/search')
      .query({ name: '%' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(pctRes.status).toBe(200);
    expect((pctRes.body.data as Array<{ code: string }>).map((e) => e.code)).toEqual(['EV-PCT']);

    const injRes = await request(app)
      .get('/api/events/search')
      .query({ name: "' OR 1=1 --" })
      .set('Authorization', `Bearer ${userToken}`);
    expect(injRes.status).toBe(200);
    expect(injRes.body.data).toEqual([]);
    expect(await db.prisma.event.count()).toBe(2);
  });

  it('SRCH-15: PUT /api/events/search validates UUID param (400) and unauthenticated search returns 401', async () => {
    const putRes = await request(app)
      .put('/api/events/search')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(putRes.status).toBe(400);

    const noAuthRes = await request(app).get('/api/events/search');
    expect(noAuthRes.status).toBe(401);
  });
});
