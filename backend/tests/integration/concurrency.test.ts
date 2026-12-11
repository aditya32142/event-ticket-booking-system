import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { truncateAllTables } from '../helpers/testDb.js';
import { createTestHarness } from '../helpers/testApp.js';
import { assertAllInvariants } from '../helpers/invariants.js';
import { createTokenService } from '../../src/services/tokenService.js';

const { env, db, app } = createTestHarness();
const tokenService = createTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
const adminToken = tokenService.sign({ sub: randomUUID(), role: 'admin' });

let server: Server;

function futureIso(daysAhead: number): string {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

async function seedUsers(count: number): Promise<Array<{ id: string; token: string }>> {
  const users = Array.from({ length: count }, (_, idx) => ({
    id: randomUUID(),
    name: `User ${idx}`,
    email: `user-${idx}-${randomUUID().slice(0, 6)}@example.com`,
    passwordHash: 'hash',
  }));
  await db.prisma.user.createMany({ data: users });
  return users.map((u) => ({
    id: u.id,
    token: tokenService.sign({ sub: u.id, role: 'user' }),
  }));
}

async function createEvent(code: string, seatsAvailable: number, ticketPrice = 100) {
  const res = await request(server)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      code,
      name: `Event ${code}`,
      venue: 'Grand Hall',
      category: 'concert',
      dateTime: futureIso(7),
      ticketPrice,
      seatsAvailable,
    });
  return res.body.data as { id: string; code: string; seatsAvailable: number; totalSeats: number };
}

function createPrng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('Concurrency and Data-Consistency Invariants (CON-01 to CON-09)', () => {
  beforeAll(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => resolve());
    });
  });

  beforeEach(async () => {
    await truncateAllTables(db.pool);
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await db.disconnect();
  });

  it('CON-01: two buyers competing for the last seat produce one 201 and one 409 SOLD_OUT', async () => {
    const [asha, ben] = await seedUsers(2);
    const event = await createEvent('E-LAST', 1);

    const [resA, resB] = await Promise.all([
      request(server)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${asha!.token}`)
        .send({ tickets: 1 }),
      request(server)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${ben!.token}`)
        .send({ tickets: 1 }),
    ]);

    const sorted = [resA, resB].sort((a, b) => a.status - b.status);
    expect(sorted[0]?.status).toBe(201);
    expect(sorted[1]?.status).toBe(409);
    expect(sorted[1]?.body.error.code).toBe('SOLD_OUT');
    expect((await db.prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(
      0,
    );
    expect(await db.prisma.booking.count({ where: { eventId: event.id, status: 'CONFIRMED' } })).toBe(
      1,
    );
    await assertAllInvariants(db.pool);
  });

  it('CON-02: demand exceeds supply (20x1 and 5x4) never oversells or returns 500', async () => {
    const users = await seedUsers(20);
    const eventA = await createEvent('E-20X1', 10);

    const batchA = await Promise.all(
      users.map((u) =>
        request(server)
          .post(`/api/events/${eventA.id}/book`)
          .set('Authorization', `Bearer ${u.token}`)
          .send({ tickets: 1 }),
      ),
    );

    const okA = batchA.filter((r) => r.status === 201);
    const conflictA = batchA.filter((r) => r.status === 409);
    const errA = batchA.filter((r) => r.status >= 500);
    expect(okA).toHaveLength(10);
    expect(conflictA).toHaveLength(10);
    expect(errA).toHaveLength(0);

    const eventB = await createEvent('E-5X4', 10);
    const batchB = await Promise.all(
      users.slice(0, 5).map((u) =>
        request(server)
          .post(`/api/events/${eventB.id}/book`)
          .set('Authorization', `Bearer ${u.token}`)
          .send({ tickets: 4 }),
      ),
    );

    const okB = batchB.filter((r) => r.status === 201);
    const errB = batchB.filter((r) => r.status >= 500);
    expect(okB.length).toBeLessThanOrEqual(2);
    expect(okB).toHaveLength(2);
    expect(errB).toHaveLength(0);
    expect((await db.prisma.event.findUniqueOrThrow({ where: { id: eventB.id } })).seatsAvailable).toBe(
      2,
    );

    await assertAllInvariants(db.pool);
  });

  it('CON-03: simultaneous double cancel returns one 200 and one 409 ALREADY_CANCELLED', async () => {
    const [asha] = await seedUsers(1);
    const event = await createEvent('E-DBL-CAN', 10);

    const bookRes = await request(server)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${asha!.token}`)
      .send({ tickets: 3 });
    const bookingId = bookRes.body.data.id as string;

    const [c1, c2] = await Promise.all([
      request(server)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${asha!.token}`),
      request(server)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${asha!.token}`),
    ]);

    const sorted = [c1, c2].sort((a, b) => a.status - b.status);
    expect(sorted[0]?.status).toBe(200);
    expect(sorted[1]?.status).toBe(409);
    expect(sorted[1]?.body.error.code).toBe('ALREADY_CANCELLED');
    expect((await db.prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(
      10,
    );

    await assertAllInvariants(db.pool);
  });

  it('CON-04: add-seats concurrent with 10 single bookings leaves exact capacity and available seats', async () => {
    const users = await seedUsers(10);
    const event = await createEvent('E-ADD-CON', 10);

    const results = await Promise.all([
      ...users.map((u) =>
        request(server)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${u.token}`)
          .send({ tickets: 1 }),
      ),
      request(server)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 }),
    ]);

    for (const res of results) {
      expect([200, 201]).toContain(res.status);
    }

    const row = await db.prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(row.seatsAvailable).toBe(50);
    expect(row.totalSeats).toBe(60);

    await assertAllInvariants(db.pool);
  });

  it('CON-05: interleaved parallel books and cancels across 5 users x 10 rounds preserve invariants', async () => {
    const users = await seedUsers(5);
    const event = await createEvent('E-INTERLEAVE', 10);

    await Promise.all(
      users.map(async (u) => {
        for (let round = 0; round < 10; round += 1) {
          const bookRes = await request(server)
            .post(`/api/events/${event.id}/book`)
            .set('Authorization', `Bearer ${u.token}`)
            .send({ tickets: 1 });
          expect(bookRes.status).toBe(201);

          const cancelRes = await request(server)
            .post(`/api/bookings/${bookRes.body.data.id as string}/cancel`)
            .set('Authorization', `Bearer ${u.token}`);
          expect(cancelRes.status).toBe(200);
        }
      }),
    );

    const row = await db.prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(row.seatsAvailable).toBe(10);
    await assertAllInvariants(db.pool);
  }, 30_000);

  it('CON-06: seeded random sequence of 200 parallel operations preserves I1 to I5 after every batch', async () => {
    const seed = 20261211;
    const rand = createPrng(seed);
    const users = await seedUsers(5);
    const events = [
      await createEvent('RND-1', 15, 100),
      await createEvent('RND-2', 8, 50),
      await createEvent('RND-3', 5, 25),
    ];

    const activeBookings: Array<{ id: string; userToken: string }> = [];
    const totalOps = 200;
    const batchSize = 10;

    for (let offset = 0; offset < totalOps; offset += batchSize) {
      const batchPromises: Array<Promise<void>> = [];

      for (let i = 0; i < batchSize; i += 1) {
        const roll = rand();
        const evt = events[Math.floor(rand() * events.length)]!;
        const user = users[Math.floor(rand() * users.length)]!;

        if (roll < 0.65) {
          const tickets = 1 + Math.floor(rand() * 3);
          batchPromises.push(
            request(server)
              .post(`/api/events/${evt.id}/book`)
              .set('Authorization', `Bearer ${user.token}`)
              .send({ tickets })
              .then((res) => {
                expect(res.status, `seed=${seed} book`).toBeLessThan(500);
                if (res.status === 201) {
                  activeBookings.push({ id: res.body.data.id as string, userToken: user.token });
                }
              }),
          );
        } else if (roll < 0.85 && activeBookings.length > 0) {
          const idx = Math.floor(rand() * activeBookings.length);
          const chosen = activeBookings.splice(idx, 1)[0]!;
          batchPromises.push(
            request(server)
              .post(`/api/bookings/${chosen.id}/cancel`)
              .set('Authorization', `Bearer ${chosen.userToken}`)
              .then((res) => {
                expect(res.status, `seed=${seed} cancel`).toBeLessThan(500);
              }),
          );
        } else if (roll < 0.93) {
          const seats = 1 + Math.floor(rand() * 5);
          batchPromises.push(
            request(server)
              .post(`/api/events/${evt.id}/add-seats`)
              .set('Authorization', `Bearer ${adminToken}`)
              .send({ seats })
              .then((res) => {
                expect(res.status, `seed=${seed} add-seats`).toBe(200);
              }),
          );
        } else {
          const newPrice = Number((50 + Math.floor(rand() * 100)).toFixed(2));
          batchPromises.push(
            request(server)
              .put(`/api/events/${evt.id}`)
              .set('Authorization', `Bearer ${adminToken}`)
              .send({
                code: evt.code,
                name: `Event ${evt.code}`,
                venue: 'Grand Hall',
                category: 'concert',
                dateTime: futureIso(7),
                ticketPrice: newPrice,
              })
              .then((res) => {
                expect(res.status, `seed=${seed} update`).toBe(200);
              }),
          );
        }
      }

      await Promise.all(batchPromises);
      await assertAllInvariants(db.pool);
    }
  }, 40_000);

  it('CON-07: concurrent price update during 10 bookings records exact old or new price per booking', async () => {
    const users = await seedUsers(10);
    const event = await createEvent('E-PRICE-CON', 20, 100);

    const results = await Promise.all([
      ...users.map((u) =>
        request(server)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${u.token}`)
          .send({ tickets: 2 }),
      ),
      request(server)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'E-PRICE-CON',
          name: 'Event E-PRICE-CON',
          venue: 'Grand Hall',
          category: 'concert',
          dateTime: futureIso(7),
          ticketPrice: 150,
        }),
    ]);

    for (const res of results) {
      expect([200, 201]).toContain(res.status);
    }

    const bookings = await db.prisma.booking.findMany({ where: { eventId: event.id } });
    expect(bookings).toHaveLength(10);
    for (const b of bookings) {
      const unit = Number(b.unitPrice.toString());
      const total = Number(b.totalPrice.toString());
      expect([100, 150]).toContain(unit);
      expect(total).toBe(unit * b.tickets);
    }
    await assertAllInvariants(db.pool);
  });

  it('CON-08: concurrent registrations with same email in different case yield one 201 and one 409', async () => {
    const [resA, resB] = await Promise.all([
      request(server).post('/api/auth/register').send({
        name: 'Asha One',
        email: 'race@example.com',
        password: 'Password123!',
      }),
      request(server).post('/api/auth/register').send({
        name: 'Asha Two',
        email: 'RACE@Example.com',
        password: 'Password123!',
      }),
    ]);

    const sorted = [resA, resB].sort((a, b) => a.status - b.status);
    expect(sorted[0]?.status).toBe(201);
    expect(sorted[1]?.status).toBe(409);
    expect(sorted[1]?.body.error.code).toBe('EMAIL_TAKEN');
    expect(await db.prisma.user.count()).toBe(1);
  });

  it('CON-09: 100 concurrent buyers racing for 1 remaining seat -> 1 x 201, 99 x 409, 0 x 500, no overselling', async () => {
    const users = await seedUsers(100);
    const lastSeatEvent = await createEvent('E-LAST-100', 1, 100);

    // (a) 100 parallel requests each asking for 1 ticket when 1 seat remains
    const results = await Promise.all(
      users.map((u) =>
        request(server)
          .post(`/api/events/${lastSeatEvent.id}/book`)
          .set('Authorization', `Bearer ${u.token}`)
          .send({ tickets: 1 }),
      ),
    );

    const successes = results.filter((r) => r.status === 201);
    const soldOuts = results.filter((r) => r.status === 409 && r.body.error.code === 'SOLD_OUT');
    const serverErrors = results.filter((r) => r.status >= 500);

    expect(successes).toHaveLength(1);
    expect(soldOuts).toHaveLength(99);
    expect(serverErrors).toHaveLength(0);
    expect(
      (await db.prisma.event.findUniqueOrThrow({ where: { id: lastSeatEvent.id } })).seatsAvailable,
    ).toBe(0);
    expect(
      await db.prisma.booking.count({ where: { eventId: lastSeatEvent.id, status: 'CONFIRMED' } }),
    ).toBe(1);

    await assertAllInvariants(db.pool);

    // (b) Afresh with 1 remaining seat, 100 parallel requests each asking for 2 tickets -> 0 x 201, 100 x 409 INSUFFICIENT_SEATS
    const insufficientEvent = await createEvent('E-LAST-100-TWO', 1, 100);
    const resultsTwo = await Promise.all(
      users.map((u) =>
        request(server)
          .post(`/api/events/${insufficientEvent.id}/book`)
          .set('Authorization', `Bearer ${u.token}`)
          .send({ tickets: 2 }),
      ),
    );

    expect(resultsTwo.filter((r) => r.status === 201)).toHaveLength(0);
    expect(
      resultsTwo.filter((r) => r.status === 409 && r.body.error.code === 'INSUFFICIENT_SEATS'),
    ).toHaveLength(100);
    expect(resultsTwo.filter((r) => r.status >= 500)).toHaveLength(0);
    expect(
      (await db.prisma.event.findUniqueOrThrow({ where: { id: insufficientEvent.id } }))
        .seatsAvailable,
    ).toBe(1);

    await assertAllInvariants(db.pool);
  }, 40_000);
});
