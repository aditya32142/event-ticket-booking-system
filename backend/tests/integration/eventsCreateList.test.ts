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

function futureIso(daysAhead: number): string {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

const baseEvent = {
  code: 'ev-100',
  name: 'Rock Night',
  venue: 'Main Arena',
  category: 'concert',
  dateTime: futureIso(7),
  ticketPrice: 499.5,
  seatsAvailable: 50,
};

describe('Events Create & List API (EVT-01 to EVT-05, EVT-11 to EVT-13)', () => {
  beforeEach(async () => {
    await truncateAllTables(db.pool);
  });

  afterAll(async () => {
    await db.disconnect();
  });

  it('EVT-01: admin creates a valid event with uppercased code and matching totalSeats', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(baseEvent);

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      code: 'EV-100',
      name: 'Rock Night',
      venue: 'Main Arena',
      category: 'concert',
      ticketPrice: 499.5,
      seatsAvailable: 50,
      totalSeats: 50,
    });
    expect(res.body.data.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
  });

  it('EVT-02 & EVT-03: rejects duplicate event code regardless of case or spaces with 409 EVENT_CODE_TAKEN', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...baseEvent, code: 'EV-100' });

    const exactDup = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...baseEvent, code: 'EV-100' });
    expect(exactDup.status).toBe(409);
    expect(exactDup.body.error.code).toBe('EVENT_CODE_TAKEN');

    const caseDup = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...baseEvent, code: ' ev-100 ' });
    expect(caseDup.status).toBe(409);
    expect(caseDup.body.error.code).toBe('EVENT_CODE_TAKEN');
    expect(await db.prisma.event.count()).toBe(1);
  });

  it('EVT-04: concurrent creates with same code produce one 201 and one 409', async () => {
    const [resA, resB] = await Promise.all([
      request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send(baseEvent),
      request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send(baseEvent),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);
    expect(await db.prisma.event.count()).toBe(1);
  });

  it('EVT-05: rejects requests missing each required field with 400 naming the field', async () => {
    const fields = ['code', 'name', 'venue', 'category', 'dateTime', 'ticketPrice', 'seatsAvailable'] as const;
    for (const field of fields) {
      const payload = { ...baseEvent } as Record<string, unknown>;
      delete payload[field];
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);
      expect(res.status, `missing ${field}`).toBe(400);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field })]),
      );
    }
  });

  it('EVT-11 & EVT-12: lists upcoming events soonest first, includes sold-out, excludes past', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...baseEvent, code: 'E-OPEN', dateTime: futureIso(7), seatsAvailable: 10 });
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...baseEvent, code: 'E-LAST', dateTime: futureIso(2), seatsAvailable: 1 });
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...baseEvent, code: 'E-SOLD', dateTime: futureIso(5), seatsAvailable: 0 });
    await db.prisma.event.create({
      data: {
        code: 'E-PAST',
        name: 'Summer Jazz Live',
        venue: 'City Arena',
        category: 'CONCERT',
        dateTime: new Date(futureIso(-1)),
        ticketPrice: '250.00',
        seatsAvailable: 10,
        totalSeats: 10,
      },
    });

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    const items = res.body.data as Array<{ code: string; seatsAvailable: number }>;
    expect(items.map((e) => e.code)).toEqual([
      'E-LAST',
      'E-SOLD',
      'E-OPEN',
    ]);
    expect(items[1]?.seatsAvailable).toBe(0);
  });

  it('EVT-13: returns 200 with empty array when no upcoming events exist', async () => {
    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: [] });
  });

  it('EVT-PAST: rejects creating an event with dateTime in the past (400 VALIDATION_ERROR)', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...baseEvent, code: 'EV-OLD', dateTime: futureIso(-1) });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'dateTime' })]),
    );
  });
});
