import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestHarness } from '../helpers/testApp.js';
import { truncateAllTables } from '../helpers/testDb.js';

function daysFromNowIso(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

describe('Admin Portal Metrics, Bookings, Customers & Seat Inventory Consistency', () => {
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
      data: { name: 'Root Admin', email: 'root@example.com', passwordHash: hash, role: 'ADMIN' },
    });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'root@example.com', password: 'AdminPassword123!' });
    return res.body.data.token as string;
  }

  async function registerCustomer(email: string, name: string): Promise<string> {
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

  it('enforces admin-only access and returns accurate Admin Overview, Bookings, and Customers', async () => {
    const adminToken = await seedAdmin();
    const customerToken = await registerCustomer('asha@example.com', 'Asha Sharma');

    // Non-admin gets 403 FORBIDDEN on all /api/admin/* endpoints
    const forbidden = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(forbidden.status).toBe(403);

    // Create 30-seat event matching Midnight Symphony (A,B Regular; C,D Silver; E Gold)
    const evRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'CON-ROCK26',
        name: 'Midnight Symphony & Indie Rock Live',
        venue: 'JLN Outdoor Arena',
        category: 'concert',
        dateTime: daysFromNowIso(7),
        ticketPrice: 999,
        seatsAvailable: 30,
      });
    const eventId = evRes.body.data.id as string;

    const layoutRes = await request(app)
      .put(`/api/events/${eventId}/seat-layout`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        categories: [
          { name: 'Regular', price: 999, color: '#64748b', rows: ['A', 'B'], seatsPerRow: 6 },
          { name: 'Silver', price: 1499, color: '#6366f1', rows: ['C', 'D'], seatsPerRow: 6 },
          { name: 'Gold', price: 2499, color: '#d97706', rows: ['E'], seatsPerRow: 6 },
        ],
      });
    expect(layoutRes.status).toBe(200);
    const seats = layoutRes.body.data.seats as Array<{ id: string; seatLabel: string }>;
    expect(seats).toHaveLength(30);
    expect(new Set(seats.map((s) => s.seatLabel)).size).toBe(30);

    // Book C3 and C4 (Silver ₹1499 x 2 = ₹2998)
    const c3 = seats.find((s) => s.seatLabel === 'C3')!;
    const c4 = seats.find((s) => s.seatLabel === 'C4')!;
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        selections: [
          { seatId: c3.id, attendeeName: 'Asha Sharma' },
          { seatId: c4.id, attendeeName: 'Rohan Verma' },
        ],
      });
    expect(bookRes.status).toBe(201);

    // Verify category & total seat inventory consistency
    const afterBookSeats = await request(app)
      .get(`/api/events/${eventId}/seats`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(afterBookSeats.body.data.event.seatsAvailable).toBe(28);
    expect(afterBookSeats.body.data.event.totalSeats).toBe(30);
    const cats = afterBookSeats.body.data.categories as Array<{
      name: string;
      availableCount: number;
      totalCount: number;
    }>;
    expect(cats).toEqual([
      expect.objectContaining({ name: 'Regular', availableCount: 12, totalCount: 12 }),
      expect.objectContaining({ name: 'Silver', availableCount: 10, totalCount: 12 }),
      expect.objectContaining({ name: 'Gold', availableCount: 6, totalCount: 6 }),
    ]);

    // Verify Admin Overview metrics match exact database state
    const overviewRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.data.metrics).toEqual({
      totalEvents: 1,
      upcomingEvents: 1,
      totalBookings: 1,
      confirmedBookings: 1,
      cancelledBookings: 0,
      registeredCustomers: 1,
      revenue: 2998,
    });

    const bookingsRes = await request(app)
      .get('/api/admin/bookings')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(bookingsRes.status).toBe(200);
    expect(bookingsRes.body.data).toHaveLength(1);
    expect(bookingsRes.body.data[0].items).toHaveLength(2);

    const customersRes = await request(app)
      .get('/api/admin/customers')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(customersRes.status).toBe(200);
    expect(customersRes.body.data).toHaveLength(1);
    expect(customersRes.body.data[0].totalSpent).toBe(2998);
  });
});
