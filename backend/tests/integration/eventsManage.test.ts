import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { truncateAllTables } from '../helpers/testDb.js';
import { createTestHarness } from '../helpers/testApp.js';
import { createTokenService } from '../../src/services/tokenService.js';

const { env, db, app } = createTestHarness();
const tokenService = createTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
const adminToken = tokenService.sign({ sub: randomUUID(), role: 'admin' });

function futureIso(daysAhead: number): string {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

async function createEventViaApi(overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      code: `EV-${randomUUID().slice(0, 6).toUpperCase()}`,
      name: 'Original Show',
      venue: 'Main Hall',
      category: 'concert',
      dateTime: futureIso(7),
      ticketPrice: 100,
      seatsAvailable: 10,
      ...overrides,
    });
  return res.body.data as {
    id: string;
    code: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
    totalSeats: number;
  };
}

describe('Events Update, Delete & Add Seats API (EVT-15 to EVT-27, AUTHZ-08)', () => {
  beforeEach(async () => {
    await truncateAllTables(db.pool);
  });

  afterAll(async () => {
    await db.disconnect();
  });

  it('EVT-15 & AUTHZ-08: admin updates event details without changing seats and updates updatedAt', async () => {
    const created = await createEventViaApi({ code: 'EV-100' });
    const beforeRow = await db.prisma.event.findUniqueOrThrow({ where: { id: created.id } });

    const newDate = futureIso(14);
    const res = await request(app)
      .put(`/api/events/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'EV-100',
        name: 'Updated Show',
        venue: 'Grand Stadium',
        category: 'sports',
        dateTime: newDate,
        ticketPrice: 250.5,
      });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      id: created.id,
      code: 'EV-100',
      name: 'Updated Show',
      venue: 'Grand Stadium',
      category: 'sports',
      ticketPrice: 250.5,
      seatsAvailable: 10,
      totalSeats: 10,
    });

    const afterRow = await db.prisma.event.findUniqueOrThrow({ where: { id: created.id } });
    expect(afterRow.updatedAt.getTime()).toBeGreaterThanOrEqual(beforeRow.updatedAt.getTime());
  });

  it('EVT-16: update unknown UUID returns 404 EVENT_NOT_FOUND and malformed ID returns 400', async () => {
    const validBody = {
      code: 'EV-100',
      name: 'Show',
      venue: 'Hall',
      category: 'concert',
      dateTime: futureIso(5),
      ticketPrice: 100,
    };

    const notFoundRes = await request(app)
      .put(`/api/events/${randomUUID()}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validBody);
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body.error.code).toBe('EVENT_NOT_FOUND');

    const badIdRes = await request(app)
      .put('/api/events/abc')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validBody);
    expect(badIdRes.status).toBe(400);
    expect(badIdRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('EVT-17: updating to another event code fails with 409 EVENT_CODE_TAKEN', async () => {
    const first = await createEventViaApi({ code: 'EV-100' });
    await createEventViaApi({ code: 'EV-200' });

    const res = await request(app)
      .put(`/api/events/${first.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'ev-200',
        name: first.name,
        venue: first.venue,
        category: first.category,
        dateTime: first.dateTime,
        ticketPrice: first.ticketPrice,
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
  });

  it('EVT-18: rejects seatsAvailable or totalSeats in PUT body with 400 pointing to add-seats', async () => {
    const created = await createEventViaApi({ code: 'EV-100', seatsAvailable: 10 });

    const res = await request(app)
      .put(`/api/events/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'EV-100',
        name: 'Updated',
        venue: 'Hall',
        category: 'concert',
        dateTime: created.dateTime,
        ticketPrice: 100,
        seatsAvailable: 99,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(JSON.stringify(res.body.error)).toMatch(/add-seats/i);

    const row = await db.prisma.event.findUniqueOrThrow({ where: { id: created.id } });
    expect(row.seatsAvailable).toBe(10);
  });

  it('EVT-19: price change leaves existing booking snapshot unchanged', async () => {
    const created = await createEventViaApi({ code: 'EV-PRICE', ticketPrice: 100 });
    const user = await db.prisma.user.create({
      data: {
        name: 'Asha',
        email: 'asha@example.com',
        passwordHash: 'hash',
      },
    });
    const booking = await db.prisma.booking.create({
      data: {
        userId: user.id,
        eventId: created.id,
        tickets: 2,
        unitPrice: '100.00',
        totalPrice: '200.00',
        status: 'CONFIRMED',
      },
    });

    const putRes = await request(app)
      .put(`/api/events/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'EV-PRICE',
        name: created.name,
        venue: created.venue,
        category: created.category,
        dateTime: created.dateTime,
        ticketPrice: 150,
      });

    expect(putRes.status).toBe(200);
    const reloaded = await db.prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(Number(reloaded.unitPrice.toString())).toBe(100);
    expect(Number(reloaded.totalPrice.toString())).toBe(200);
  });

  it('EVT-20: admin deletes an event with no bookings (204)', async () => {
    const created = await createEventViaApi({ code: 'EV-DEL' });

    const delRes = await request(app)
      .delete(`/api/events/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(204);

    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.body.data).toEqual([]);
  });

  it('EVT-21: blocks deletion when CONFIRMED bookings exist, requires confirmation for CANCELLED-only bookings, and deletes cancelled history transactionally when confirmed', async () => {
    const cancelledEvent = await createEventViaApi({ code: 'EV-CANCELLED-DEL' });
    const confirmedEvent = await createEventViaApi({ code: 'EV-CONFIRMED-KEEP' });
    const user = await db.prisma.user.create({
      data: { name: 'Asha', email: 'asha@example.com', passwordHash: 'hash' },
    });
    await db.prisma.booking.create({
      data: {
        userId: user.id,
        eventId: cancelledEvent.id,
        tickets: 1,
        unitPrice: '100.00',
        totalPrice: '100.00',
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
    });
    await db.prisma.booking.create({
      data: {
        userId: user.id,
        eventId: confirmedEvent.id,
        tickets: 1,
        unitPrice: '100.00',
        totalPrice: '100.00',
        status: 'CONFIRMED',
      },
    });

    // Confirmed bookings always block deletion even with confirmCancelledCleanup=true
    const blockedRes = await request(app)
      .delete(`/api/events/${confirmedEvent.id}?confirmCancelledCleanup=true`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(blockedRes.status).toBe(409);
    expect(blockedRes.body.error.code).toBe('EVENT_HAS_BOOKINGS');

    // Cancelled-only bookings require explicit confirmation first
    const confirmNeededRes = await request(app)
      .delete(`/api/events/${cancelledEvent.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(confirmNeededRes.status).toBe(409);
    expect(confirmNeededRes.body.error.code).toBe('EVENT_HAS_CANCELLED_BOOKINGS');

    // Explicit confirmation deletes the event and its cancelled booking records transactionally
    const delRes = await request(app)
      .delete(`/api/events/${cancelledEvent.id}?confirmCancelledCleanup=true`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(204);

    // Remaining event and its confirmed booking are preserved
    expect(await db.prisma.event.count()).toBe(1);
    expect(await db.prisma.booking.count()).toBe(1);
    const remainingBooking = await db.prisma.booking.findFirst();
    expect(remainingBooking?.eventId).toBe(confirmedEvent.id);
    expect(remainingBooking?.status).toBe('CONFIRMED');
  });

  it('EVT-22: deleting an unknown event returns 404 EVENT_NOT_FOUND', async () => {
    const delRes = await request(app)
      .delete(`/api/events/${randomUUID()}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(404);
    expect(delRes.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('EVT-23 & EVT-27: add-seats atomically increases seatsAvailable and totalSeats, reviving sold-out event', async () => {
    const open = await createEventViaApi({ code: 'EV-ADD', seatsAvailable: 10 });
    const res1 = await request(app)
      .post(`/api/events/${open.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(res1.status).toBe(200);
    expect(res1.body.data.seatsAvailable).toBe(60);
    expect(res1.body.data.totalSeats).toBe(60);

    const sold = await createEventViaApi({ code: 'EV-SOLD', seatsAvailable: 0 });
    const res2 = await request(app)
      .post(`/api/events/${sold.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 });

    expect(res2.status).toBe(200);
    expect(res2.body.data.seatsAvailable).toBe(5);
    expect(res2.body.data.totalSeats).toBe(5);
  });

  it('EVT-24: rejects invalid add-seats values with 400 and leaves seats unchanged', async () => {
    const created = await createEventViaApi({ code: 'EV-BAD-SEATS', seatsAvailable: 10 });

    for (const body of [{ seats: 0 }, { seats: -5 }, { seats: 1.5 }, { seats: '10' }, {}]) {
      const res = await request(app)
        .post(`/api/events/${created.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }

    const row = await db.prisma.event.findUniqueOrThrow({ where: { id: created.id } });
    expect(row.seatsAvailable).toBe(10);
  });

  it('EVT-26: add-seats on unknown event returns 404 EVENT_NOT_FOUND', async () => {
    const res = await request(app)
      .post(`/api/events/${randomUUID()}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });
});
