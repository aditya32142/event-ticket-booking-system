import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestHarness } from '../helpers/testApp.js';
import { truncateAllTables } from '../helpers/testDb.js';

function daysFromNowIso(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

describe('Engagement Features: Notifications, Following, PDF & QR Validation', () => {
  const { db, app } = createTestHarness();

  beforeEach(async () => {
    await truncateAllTables(db.pool);
  });

  afterAll(async () => {
    await db.disconnect();
  });

  async function seedAdminToken(): Promise<string> {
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
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'Password123!' });
    return login.body.data.token as string;
  }

  it('creates booking & cancellation notifications, downloads PDF ticket, and validates QR ticketCode', async () => {
    const adminToken = await seedAdminToken();
    const userToken = await registerUser('asha@example.com', 'Asha');
    const otherToken = await registerUser('ben@example.com', 'Ben');

    const evRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'CON-QR1',
        name: 'Summer Jazz Night',
        venue: 'City Hall',
        organizerName: 'BlueNote Live',
        category: 'concert',
        dateTime: daysFromNowIso(5),
        ticketPrice: 499,
        seatsAvailable: 20,
      });
    expect(evRes.status).toBe(201);
    const eventId = evRes.body.data.id as string;

    // Book tickets -> creates ticketCode and BOOKING_CONFIRMED notification
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.data.id as string;
    const ticketCode = bookRes.body.data.ticketCode as string;
    expect(ticketCode).toMatch(/^ETX-[A-F0-9]{10}$/);

    // Notifications list shows unread booking confirmation
    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${userToken}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.data.unreadCount).toBe(1);
    expect(notifRes.body.data.notifications[0].type).toBe('BOOKING_CONFIRMED');

    // Download PDF ticket (owner succeeds, unrelated user gets 403)
    const forbiddenPdf = await request(app)
      .get(`/api/bookings/${bookingId}/ticket.pdf`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(forbiddenPdf.status).toBe(403);

    const pdfRes = await request(app)
      .get(`/api/bookings/${bookingId}/ticket.pdf`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(Buffer.from(pdfRes.body as Uint8Array).subarray(0, 4).toString()).toBe('%PDF');

    // Admin validates QR / ticketCode (first succeeds, second rejects as ALREADY_CHECKED_IN)
    const checkInRes = await request(app)
      .post('/api/bookings/validate-ticket')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketCode });
    expect(checkInRes.status).toBe(200);
    expect(checkInRes.body.data.valid).toBe(true);
    expect(checkInRes.body.data.booking.checkedInAt).toBeTruthy();

    const dupCheckIn = await request(app)
      .post('/api/bookings/validate-ticket')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketCode });
    expect(dupCheckIn.status).toBe(409);
    expect(dupCheckIn.body.error.code).toBe('ALREADY_CHECKED_IN');

    // Cancel booking creates BOOKING_CANCELLED notification
    await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    const afterCancelNotif = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${userToken}`);
    expect(afterCancelNotif.body.data.unreadCount).toBe(2);
    expect(afterCancelNotif.body.data.notifications[0].type).toBe('BOOKING_CANCELLED');

    // Mark all read clears unreadCount
    await request(app)
      .post('/api/notifications/read-all')
      .set('Authorization', `Bearer ${userToken}`);
    const cleared = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${userToken}`);
    expect(cleared.body.data.unreadCount).toBe(0);
  });

  it('supports following events and organizers and notifies followers when event updates', async () => {
    const adminToken = await seedAdminToken();
    const userToken = await registerUser('asha@example.com', 'Asha');

    const evRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'EV-FOL1',
        name: 'Acoustic Sessions',
        venue: 'Studio Hall',
        organizerName: 'Moonlight Collective',
        category: 'concert',
        dateTime: daysFromNowIso(7),
        ticketPrice: 750,
        seatsAvailable: 30,
      });
    const eventId = evRes.body.data.id as string;

    const followRes = await request(app)
      .post(`/api/events/${eventId}/follow`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(followRes.status).toBe(200);
    expect(followRes.body.data.eventIds).toContain(eventId);

    const orgFollowRes = await request(app)
      .post('/api/follows/organizers')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ organizerName: 'Moonlight Collective' });
    expect(orgFollowRes.status).toBe(200);
    expect(orgFollowRes.body.data.organizers).toContain('Moonlight Collective');

    // Admin updates event -> follower receives EVENT_UPDATED notification
    await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'EV-FOL1',
        name: 'Acoustic Sessions Deluxe',
        venue: 'Grand Studio Hall',
        organizerName: 'Moonlight Collective',
        category: 'concert',
        dateTime: daysFromNowIso(8),
        ticketPrice: 799,
      });

    const notifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${userToken}`);
    expect(notifs.body.data.notifications[0].type).toBe('EVENT_UPDATED');

    // Unfollow removes eventId
    const unfollow = await request(app)
      .delete(`/api/events/${eventId}/follow`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(unfollow.status).toBe(200);
    expect(unfollow.body.data.eventIds).not.toContain(eventId);
  });
});
