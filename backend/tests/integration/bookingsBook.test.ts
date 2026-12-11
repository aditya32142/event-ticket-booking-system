import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { truncateAllTables } from '../helpers/testDb.js';
import { createTestHarness } from '../helpers/testApp.js';
import { createTokenService } from '../../src/services/tokenService.js';
import { createApp } from '../../src/app.js';
import {
  BookingService,
  type BookingTxRepository,
  type TransactionRunner,
} from '../../src/modules/bookings/bookingService.js';
import { systemClock } from '../../src/domain/clock.js';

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
      seatsAvailable: 10,
      ...overrides,
    });
  return res.body.data as { id: string; code: string; seatsAvailable: number };
}

describe('Book Tickets API (BK-01, BK-02, BK-04 to BK-10, BK-13 to BK-17)', () => {
  beforeEach(async () => {
    await truncateAllTables(db.pool);
  });

  afterAll(async () => {
    await db.disconnect();
  });

  it('BK-01 & BK-04 & BK-05: books tickets, snapshots price, and decrements seats to 0', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const event = await createEvent({ code: 'E-OPEN', ticketPrice: 100, seatsAvailable: 10 });

    const res1 = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 2 });

    expect(res1.status).toBe(201);
    expect(res1.body.data).toMatchObject({
      eventId: event.id,
      tickets: 2,
      unitPrice: 100,
      totalPrice: 200,
      status: 'confirmed',
      cancelledAt: null,
      canCancel: true,
    });
    expect(res1.body.data.event.code).toBe('E-OPEN');

    const res2 = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 1 });
    expect(res2.status).toBe(201);

    const resAll = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 7 });
    expect(resAll.status).toBe(201);

    const row = await db.prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(row.seatsAvailable).toBe(0);
  });

  it('BK-02: price snapshot survives subsequent admin price update', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const ben = await registerAndToken('Ben', 'ben@example.com');
    const event = await createEvent({ code: 'E-OPEN', ticketPrice: 100, seatsAvailable: 10 });

    const ashaBook = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 1 });
    expect(ashaBook.status).toBe(201);
    expect(ashaBook.body.data.unitPrice).toBe(100);

    await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'E-OPEN',
        name: 'Concert',
        venue: 'Arena',
        category: 'concert',
        dateTime: daysFromNowIso(7),
        ticketPrice: 150,
      });

    const benBook = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${ben.token}`)
      .send({ tickets: 1 });
    expect(benBook.status).toBe(201);
    expect(benBook.body.data.unitPrice).toBe(150);

    const ashaReloaded = await db.prisma.booking.findUniqueOrThrow({
      where: { id: ashaBook.body.data.id as string },
    });
    expect(Number(ashaReloaded.unitPrice.toString())).toBe(100);
  });

  it('BK-06 & BK-07: rejects insufficient seats and sold-out events with 409 without changing seats', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const open = await createEvent({ code: 'E-OPEN', seatsAvailable: 10 });
    const sold = await createEvent({ code: 'E-SOLD', seatsAvailable: 0 });

    const tooMany = await request(app)
      .post(`/api/events/${open.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 11 });
    expect(tooMany.status).toBe(409);
    expect(tooMany.body.error.code).toBe('INSUFFICIENT_SEATS');
    expect(tooMany.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ seatsAvailable: 10 })]),
    );
    expect((await db.prisma.event.findUniqueOrThrow({ where: { id: open.id } })).seatsAvailable).toBe(
      10,
    );

    const soldOut = await request(app)
      .post(`/api/events/${sold.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 1 });
    expect(soldOut.status).toBe(409);
    expect(soldOut.body.error.code).toBe('SOLD_OUT');
    expect(await db.prisma.booking.count()).toBe(0);
  });

  it('BK-08 & BK-09: rejects invalid ticket counts and malformed bodies with 400', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const open = await createEvent({ code: 'E-OPEN', seatsAvailable: 10 });

    const invalidBodies: unknown[] = [
      { tickets: 0 },
      { tickets: -1 },
      { tickets: 1.5 },
      { tickets: '2' },
      { tickets: null },
      { tickets: true },
      { tickets: [] },
      { tickets: {} },
      {},
      [],
    ];

    for (const body of invalidBodies) {
      const res = await request(app)
        .post(`/api/events/${open.id}/book`)
        .set('Authorization', `Bearer ${asha.token}`)
        .send(body as object);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }

    const noBodyRes = await request(app)
      .post(`/api/events/${open.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`);
    expect(noBodyRes.status).toBe(400);

    expect((await db.prisma.event.findUniqueOrThrow({ where: { id: open.id } })).seatsAvailable).toBe(
      10,
    );
    expect(await db.prisma.booking.count()).toBe(0);
  });

  it('BK-10: rejects booking for an event that has already started with 409 EVENT_STARTED', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const past = await db.prisma.event.create({
      data: {
        code: 'E-PAST',
        name: 'Past Event',
        venue: 'Arena',
        category: 'CONCERT',
        dateTime: new Date(daysFromNowIso(-1)),
        ticketPrice: '100.00',
        seatsAvailable: 10,
        totalSeats: 10,
      },
    });

    const res = await request(app)
      .post(`/api/events/${past.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect(await db.prisma.booking.count()).toBe(0);
  });

  it('BK-13 & BK-14: handles unknown/malformed event IDs and unauthenticated calls', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const open = await createEvent({ code: 'E-OPEN', seatsAvailable: 10 });

    const unknownRes = await request(app)
      .post(`/api/events/${randomUUID()}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 1 });
    expect(unknownRes.status).toBe(404);
    expect(unknownRes.body.error.code).toBe('EVENT_NOT_FOUND');

    const malformedRes = await request(app)
      .post('/api/events/abc/book')
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 1 });
    expect(malformedRes.status).toBe(400);

    const noAuthRes = await request(app).post(`/api/events/${open.id}/book`).send({ tickets: 1 });
    expect(noAuthRes.status).toBe(401);
    expect((await db.prisma.event.findUniqueOrThrow({ where: { id: open.id } })).seatsAvailable).toBe(
      10,
    );
  });

  it('BK-15 & BK-16: allows same user to book twice and allows admin to book', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const adminUser = await db.prisma.user.create({
      data: { name: 'Root', email: 'root@example.com', passwordHash: 'hash', role: 'ADMIN' },
    });
    const rootToken = tokenService.sign({ sub: adminUser.id, role: 'admin' });
    const open = await createEvent({ code: 'E-OPEN', seatsAvailable: 10 });

    const first = await request(app)
      .post(`/api/events/${open.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 2 });
    const second = await request(app)
      .post(`/api/events/${open.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 3 });
    const third = await request(app)
      .post(`/api/events/${open.id}/book`)
      .set('Authorization', `Bearer ${rootToken}`)
      .send({ tickets: 1 });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(third.status).toBe(201);
    expect((await db.prisma.event.findUniqueOrThrow({ where: { id: open.id } })).seatsAvailable).toBe(
      4,
    );
  });

  it('BK-17: rolls back seat reservation in PostgreSQL when booking insert fails', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const open = await createEvent({ code: 'E-ROLL', seatsAvailable: 10 });

    const failingRunner: TransactionRunner = {
      run(fn) {
        return db.prisma.$transaction(async (tx) => {
          const repo: BookingTxRepository = {
            async reserveEventSeats(eventId, tickets, now) {
              const rows = await tx.$queryRaw<
                Array<{
                  id: string;
                  code: string;
                  name: string;
                  venue: string;
                  category: 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';
                  dateTime: Date;
                  ticketPrice: { toString(): string };
                  seatsAvailable: number;
                }>
              >`
                UPDATE "events"
                SET "seatsAvailable" = "seatsAvailable" - ${tickets}, "updatedAt" = NOW()
                WHERE "id" = ${eventId}::uuid AND "seatsAvailable" >= ${tickets} AND "dateTime" > ${now}
                RETURNING "id", "code", "name", "venue", "category", "dateTime", "ticketPrice", "seatsAvailable"
              `;
              const row = rows[0];
              if (!row) return null;
              return {
                id: row.id,
                code: row.code,
                name: row.name,
                venue: row.venue,
                category: row.category.toLowerCase() as 'concert' | 'conference' | 'sports' | 'theatre',
                dateTime: row.dateTime,
                ticketPrice: Number(row.ticketPrice.toString()),
                seatsAvailable: row.seatsAvailable,
              };
            },
            findEventForFailureReason: () => Promise.resolve(null),
            createBooking: () => Promise.reject(new Error('Simulated booking write failure')),
            findBookingWithEvent: () => Promise.resolve(null),
            markCancelledIfConfirmed: () => Promise.resolve(0),
            addAvailableSeats: () => Promise.resolve(),
          };
          return fn(repo);
        });
      },
    };

    const customApp = createApp({
      env,
      prisma: db.prisma,
      bookingServiceOverride: new BookingService(failingRunner, systemClock),
    });

    const res = await request(customApp)
      .post(`/api/events/${open.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 2 });

    expect(res.status).toBe(500);
    expect((await db.prisma.event.findUniqueOrThrow({ where: { id: open.id } })).seatsAvailable).toBe(
      10,
    );
    expect(await db.prisma.booking.count()).toBe(0);
  });
});
