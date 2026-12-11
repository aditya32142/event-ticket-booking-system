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

describe('Cancel Booking API (CAN-01 to CAN-05, CAN-07 to CAN-12)', () => {
  beforeEach(async () => {
    await truncateAllTables(db.pool);
  });

  afterAll(async () => {
    await db.disconnect();
  });

  it('CAN-01 & CAN-11: owner cancels multi-ticket booking before event and restores exact seats', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const event = await createEvent({ code: 'E-OPEN', seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 3 });
    const bookingId = bookRes.body.data.id as string;

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${asha.token}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data).toMatchObject({
      id: bookingId,
      status: 'cancelled',
      canCancel: false,
    });
    expect(cancelRes.body.data.cancelledAt).toBeTypeOf('string');
    expect((await db.prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(
      10,
    );
  });

  it('CAN-02: cancelling an already-cancelled booking fails with 409 ALREADY_CANCELLED without raising seats again', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const event = await createEvent({ code: 'E-OPEN', seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 3 });
    const bookingId = bookRes.body.data.id as string;

    await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${asha.token}`);

    const secondCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${asha.token}`);

    expect(secondCancel.status).toBe(409);
    expect(secondCancel.body.error.code).toBe('ALREADY_CANCELLED');
    expect((await db.prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(
      10,
    );
  });

  it('CAN-03 & CAN-04: another user or admin cannot cancel someone else booking (403 FORBIDDEN)', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const ben = await registerAndToken('Ben', 'ben@example.com');
    const event = await createEvent({ code: 'E-OPEN', seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 2 });
    const bookingId = bookRes.body.data.id as string;

    const benCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${ben.token}`);
    expect(benCancel.status).toBe(403);
    expect(benCancel.body.error.code).toBe('FORBIDDEN');

    const rootCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(rootCancel.status).toBe(403);
    expect(rootCancel.body.error.code).toBe('FORBIDDEN');

    expect((await db.prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(
      8,
    );
  });

  it('CAN-05: cannot cancel a booking after the event has started (409 EVENT_STARTED)', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const pastEvent = await db.prisma.event.create({
      data: {
        code: 'E-PAST',
        name: 'Past Event',
        venue: 'Arena',
        category: 'CONCERT',
        dateTime: new Date(daysFromNowIso(-1)),
        ticketPrice: '100.00',
        seatsAvailable: 5,
        totalSeats: 5,
      },
    });
    const booking = await db.prisma.booking.create({
      data: {
        userId: asha.userId,
        eventId: pastEvent.id,
        tickets: 1,
        unitPrice: '100.00',
        totalPrice: '100.00',
        status: 'CONFIRMED',
      },
    });

    const res = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${asha.token}`);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    const reloaded = await db.prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(reloaded.status).toBe('CONFIRMED');
  });

  it('CAN-07 & CAN-08: handles unknown/malformed booking IDs and unauthenticated calls', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');

    const notFound = await request(app)
      .post(`/api/bookings/${randomUUID()}/cancel`)
      .set('Authorization', `Bearer ${asha.token}`);
    expect(notFound.status).toBe(404);
    expect(notFound.body.error.code).toBe('BOOKING_NOT_FOUND');

    const badId = await request(app)
      .post('/api/bookings/abc/cancel')
      .set('Authorization', `Bearer ${asha.token}`);
    expect(badId.status).toBe(400);

    const noAuth = await request(app).post(`/api/bookings/${randomUUID()}/cancel`);
    expect(noAuth.status).toBe(401);
  });

  it('CAN-09: freed seats from cancellation can be booked by another user', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const ben = await registerAndToken('Ben', 'ben@example.com');
    const lastEvent = await createEvent({ code: 'E-LAST', seatsAvailable: 1 });

    const ashaBook = await request(app)
      .post(`/api/events/${lastEvent.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 1 });
    expect(ashaBook.status).toBe(201);

    const cancelRes = await request(app)
      .post(`/api/bookings/${ashaBook.body.data.id as string}/cancel`)
      .set('Authorization', `Bearer ${asha.token}`);
    expect(cancelRes.status).toBe(200);

    const benBook = await request(app)
      .post(`/api/events/${lastEvent.id}/book`)
      .set('Authorization', `Bearer ${ben.token}`)
      .send({ tickets: 1 });
    expect(benBook.status).toBe(201);
  });

  it('CAN-10: failure while returning seats rolls back booking cancellation in PostgreSQL', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const open = await createEvent({ code: 'E-ROLL-CAN', seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${open.id}/book`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ tickets: 3 });
    const bookingId = bookRes.body.data.id as string;

    const failingRunner: TransactionRunner = {
      run(fn) {
        return db.prisma.$transaction(async (tx) => {
          const repo: BookingTxRepository = {
            reserveEventSeats: () => Promise.resolve(null),
            findEventForFailureReason: () => Promise.resolve(null),
            createBooking: () => Promise.reject(new Error('not used')),
            async findBookingWithEvent(id) {
              const b = await tx.booking.findUnique({ where: { id }, include: { event: true } });
              if (!b) return null;
              return {
                id: b.id,
                userId: b.userId,
                eventId: b.eventId,
                tickets: b.tickets,
                unitPrice: Number(b.unitPrice.toString()),
                totalPrice: Number(b.totalPrice.toString()),
                status: b.status === 'CANCELLED' ? 'cancelled' : 'confirmed',
                bookedAt: b.bookedAt,
                cancelledAt: b.cancelledAt,
                event: {
                  id: b.event.id,
                  code: b.event.code,
                  name: b.event.name,
                  venue: b.event.venue,
                  category: b.event.category.toLowerCase() as 'concert' | 'conference' | 'sports' | 'theatre',
                  dateTime: b.event.dateTime,
                },
              };
            },
            async markCancelledIfConfirmed(id, cancelledAt) {
              const res = await tx.booking.updateMany({
                where: { id, status: 'CONFIRMED' },
                data: { status: 'CANCELLED', cancelledAt },
              });
              return res.count;
            },
            addAvailableSeats: () => Promise.reject(new Error('Simulated seat restore failure')),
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
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${asha.token}`);

    expect(res.status).toBe(500);
    const reloadedBooking = await db.prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
    expect(reloadedBooking.status).toBe('CONFIRMED');
    expect((await db.prisma.event.findUniqueOrThrow({ where: { id: open.id } })).seatsAvailable).toBe(
      7,
    );
  });

  it('CAN-12: enforces precedence 404 -> 403 -> 409 ALREADY_CANCELLED -> 409 EVENT_STARTED', async () => {
    const asha = await registerAndToken('Asha', 'asha@example.com');
    const ben = await registerAndToken('Ben', 'ben@example.com');
    const pastEvent = await db.prisma.event.create({
      data: {
        code: 'E-PAST-CAN',
        name: 'Past Event',
        venue: 'Arena',
        category: 'CONCERT',
        dateTime: new Date(daysFromNowIso(-1)),
        ticketPrice: '100.00',
        seatsAvailable: 5,
        totalSeats: 5,
      },
    });
    const cancelledOnPast = await db.prisma.booking.create({
      data: {
        userId: asha.userId,
        eventId: pastEvent.id,
        tickets: 1,
        unitPrice: '100.00',
        totalPrice: '100.00',
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
    });

    const aRes = await request(app)
      .post(`/api/bookings/${randomUUID()}/cancel`)
      .set('Authorization', `Bearer ${asha.token}`);
    expect(aRes.status).toBe(404);

    const bRes = await request(app)
      .post(`/api/bookings/${cancelledOnPast.id}/cancel`)
      .set('Authorization', `Bearer ${ben.token}`);
    expect(bRes.status).toBe(403);

    const cRes = await request(app)
      .post(`/api/bookings/${cancelledOnPast.id}/cancel`)
      .set('Authorization', `Bearer ${asha.token}`);
    expect(cRes.status).toBe(409);
    expect(cRes.body.error.code).toBe('ALREADY_CANCELLED');
  });
});
