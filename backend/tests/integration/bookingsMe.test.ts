import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { truncateAllTables } from '../helpers/testDb.js';
import { createTestHarness } from '../helpers/testApp.js';
import { createTokenService } from '../../src/services/tokenService.js';

const { env, db, app } = createTestHarness();
const tokenService = createTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
const adminToken = tokenService.sign({ sub: randomUUID(), role: 'admin' });

function daysFromNowIso(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

async function registerAndToken(name: string, email: string): Promise<{ userId: string; token: string }> {
  const reg = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  const login = await request(app).post('/api/auth/login').send({
    email,
    password: 'Password123!',
  });
  return {
    userId: reg.body.data.user.id as string,
    token: login.body.data.token as string,
  };
}

async function createEvent(overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      code: `EV-${randomUUID().slice(0, 6).toUpperCase()}`,
      name: 'Concert',
      venue: 'Arena',
      category: 'concert',
      dateTime: daysFromNowIso(7),
      ticketPrice: 100,
      seatsAvailable: 20,
      ...overrides,
    });
  return res.body.data as { id: string; code: string; name: string; venue: string; dateTime: string };
}

describe('My Bookings API (MB-01 to MB-08)', () => {
  beforeEach(async () => {
    await truncateAllTables(db.pool);
  });

  afterAll(async () => {
    await db.disconnect();
  });

  it('MB-01, MB-02, MB-03 & MB-06: returns only caller bookings newest first, including cancelled and event summary', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const ben = await registerAndToken('Ben', 'ben@example.com');
    const event1 = await createEvent({ code: 'EV-ONE', name: 'Show One', venue: 'Hall 1' });
    const event2 = await createEvent({ code: 'EV-TWO', name: 'Show Two', venue: 'Hall 2' });

    const b1 = await request(app)
      .post(`/api/events/${event1.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 1 });
    await request(app)
      .post(`/api/events/${event1.id}/book`)
      .set('Authorization', `Bearer ${ben.token}`)
      .send({ tickets: 1 });
    const b2 = await request(app)
      .post(`/api/events/${event2.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 2 });

    await request(app)
      .post(`/api/bookings/${b1.body.data.id as string}/cancel`)
      .set('Authorization', `Bearer ${asha.token}`);

    const res = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${asha.token}`);

    expect(res.status).toBe(200);
    const items = res.body.data as Array<{
      id: string;
      status: string;
      canCancel: boolean;
      event: { code: string; name: string; venue: string; dateTime: string };
    }>;

    expect(items).toHaveLength(2);
    expect(items.map((i) => i.id)).toEqual([b2.body.data.id, b1.body.data.id]);
    expect(items[0]?.status).toBe('confirmed');
    expect(items[1]?.status).toBe('cancelled');
    expect(items[0]?.event).toMatchObject({
      code: 'EV-TWO',
      name: 'Show Two',
      venue: 'Hall 2',
      dateTime: event2.dateTime,
    });
  });

  it('MB-04 & MB-05: returns empty array for user with no bookings and 401 when unauthenticated', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');

    const emptyRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${asha.token}`);
    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body).toEqual({ data: [] });

    const noAuth = await request(app).get('/api/bookings/me');
    expect(noAuth.status).toBe(401);
  });

  it('MB-07 & MB-08: sets canCancel true only for confirmed bookings on future events', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const futureEvent = await createEvent({ code: 'EV-FUT', dateTime: daysFromNowIso(5) });
    const pastEvent = await db.prisma.event.create({
      data: {
        code: 'EV-PAST',
        name: 'Past Event',
        venue: 'Arena',
        category: 'CONCERT',
        dateTime: new Date(daysFromNowIso(-1)),
        ticketPrice: '100.00',
        seatsAvailable: 10,
        totalSeats: 10,
      },
    });

    const futureConfirmed = await request(app)
      .post(`/api/events/${futureEvent.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 1 });

    const futureCancelled = await request(app)
      .post(`/api/events/${futureEvent.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 1 });
    await request(app)
      .post(`/api/bookings/${futureCancelled.body.data.id as string}/cancel`)
      .set('Authorization', `Bearer ${asha.token}`);

    const pastConfirmed = await db.prisma.booking.create({
      data: {
        userId: asha.userId,
        eventId: pastEvent.id,
        tickets: 1,
        unitPrice: '100.00',
        totalPrice: '100.00',
        status: 'CONFIRMED',
        bookedAt: new Date(Date.now() + 5000),
      },
    });

    const res = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${asha.token}`);

    expect(res.status).toBe(200);
    const byId = new Map(
      (res.body.data as Array<{ id: string; canCancel: boolean }>).map((b) => [b.id, b]),
    );
    expect(byId.get(futureConfirmed.body.data.id as string)?.canCancel).toBe(true);
    expect(byId.get(futureCancelled.body.data.id as string)?.canCancel).toBe(false);
    expect(byId.get(pastConfirmed.id)?.canCancel).toBe(false);
  });
});
