import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestHarness } from '../helpers/testApp.js';
import { truncateAllTables } from '../helpers/testDb.js';

function daysFromNowIso(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

describe('Assigned Seating, Multi-Attendee Booking & Concurrent Seat Lock Integration', () => {
  const { db, app } = createTestHarness();

  beforeEach(async () => {
    await truncateAllTables(db.pool);
  });

  afterAll(async () => {
    await db.disconnect();
  });

  async function seedAdmin(): Promise<string> {
    const hash = await bcrypt.hash('AdminPassword123!', 10);
    await db.prisma.user.create({
      data: { name: 'Root', email: 'root@example.com', passwordHash: hash, role: 'ADMIN' },
    });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'root@example.com', password: 'AdminPassword123!' });
    return res.body.data.token as string;
  }

  async function registerUser(email: string, name: string): Promise<string> {
    await request(app).post('/api/auth/register').send({
      name,
      email,
      password: 'Password123!',
    });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'Password123!' });
    return res.body.data.token as string;
  }

  it('configures 3-tier seats, updates startingPrice when cheapest tier sells out, books multi-attendees, and restores seats on cancel', async () => {
    const adminToken = await seedAdmin();
    const userToken = await registerUser('asha@example.com', 'Asha Sharma');

    const evRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'EV-SEATS',
        name: 'Grand Theatre Night',
        venue: 'Prithvi Stage',
        category: 'theatre',
        dateTime: daysFromNowIso(10),
        ticketPrice: 500,
        seatsAvailable: 6,
      });
    expect(evRes.status).toBe(201);
    const eventId = evRes.body.data.id as string;

    const layoutRes = await request(app)
      .put(`/api/events/${eventId}/seat-layout`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        categories: [
          { name: 'Regular', price: 500, color: '#64748b', rows: ['A'], seatsPerRow: 1 },
          { name: 'Silver', price: 1000, color: '#6366f1', rows: ['B'], seatsPerRow: 2 },
          { name: 'Gold', price: 2000, color: '#d97706', rows: ['C'], seatsPerRow: 2 },
        ],
      });
    expect(layoutRes.status).toBe(200);
    expect(layoutRes.body.data.event.hasAssignedSeating).toBe(true);
    expect(layoutRes.body.data.event.startingPrice).toBe(500);
    expect(layoutRes.body.data.seats).toHaveLength(5);

    const seats = layoutRes.body.data.seats as Array<{ id: string; seatLabel: string }>;
    const a1 = seats.find((s) => s.seatLabel === 'A1')!;
    const b1 = seats.find((s) => s.seatLabel === 'B1')!;
    const c1 = seats.find((s) => s.seatLabel === 'C1')!;

    // Admin blocks B1 and verifies available count drops
    const blockRes = await request(app)
      .patch(`/api/events/${eventId}/seats/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seatIds: [b1.id], status: 'blocked' });
    expect(blockRes.status).toBe(200);
    expect(blockRes.body.data.event.seatsAvailable).toBe(4);

    // Booking blocked seat is rejected
    const blockedBook = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        selections: [
          { seatId: b1.id, attendeeName: 'Asha Sharma', attendeeEmail: 'asha@example.com' },
        ],
      });
    expect(blockedBook.status).toBe(409);

    // Customer books Regular (A1, ₹500) + Gold (C1, ₹2000) with distinct attendees
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        selections: [
          {
            seatId: a1.id,
            attendeeName: 'Asha Sharma',
            attendeeEmail: 'asha@example.com',
            attendeePhone: '+91 98765 43210',
          },
          {
            seatId: c1.id,
            attendeeName: 'Rohan Verma',
            attendeeEmail: 'rohan@example.com',
          },
        ],
      });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.totalPrice).toBe(2500);
    expect(bookRes.body.data.items).toHaveLength(2);
    const bookingId = bookRes.body.data.id as string;

    // Regular tier (A1) is now sold out -> startingPrice shifts automatically to Silver (1000)
    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    const eventsList = listRes.body.data as Array<{
      id: string;
      startingPrice: number;
      seatsAvailable: number;
    }>;
    const updatedEvent = eventsList.find((e) => e.id === eventId)!;
    expect(updatedEvent.startingPrice).toBe(1000);
    expect(updatedEvent.seatsAvailable).toBe(2);

    // Cancelling booking restores A1 & C1 to AVAILABLE and returns startingPrice to 500
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(200);

    const afterCancelSeats = await request(app)
      .get(`/api/events/${eventId}/seats`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(afterCancelSeats.body.data.event.startingPrice).toBe(500);
    expect(afterCancelSeats.body.data.event.seatsAvailable).toBe(4);
  });

  it('prevents concurrent double-booking of the same assigned seat', async () => {
    const adminToken = await seedAdmin();
    const userA = await registerUser('a@example.com', 'Buyer A');
    const userB = await registerUser('b@example.com', 'Buyer B');

    const evRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'EV-RACE',
        name: 'Race Seat Show',
        venue: 'Arena',
        category: 'concert',
        dateTime: daysFromNowIso(5),
        ticketPrice: 999,
        seatsAvailable: 2,
      });
    const eventId = evRes.body.data.id as string;

    const layoutRes = await request(app)
      .put(`/api/events/${eventId}/seat-layout`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        categories: [{ name: 'Gold', price: 999, color: '#d97706', rows: ['A'], seatsPerRow: 2 }],
      });
    const seatId = layoutRes.body.data.seats[0].id as string;

    const [resA, resB] = await Promise.all([
      request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userA}`)
        .send({
          selections: [{ seatId, attendeeName: 'Buyer A', attendeeEmail: 'a@example.com' }],
        }),
      request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userB}`)
        .send({
          selections: [{ seatId, attendeeName: 'Buyer B', attendeeEmail: 'b@example.com' }],
        }),
    ]);

    const statuses = [resA.status, resB.status].sort((x, y) => x - y);
    expect(statuses).toEqual([201, 409]);
  });
});
