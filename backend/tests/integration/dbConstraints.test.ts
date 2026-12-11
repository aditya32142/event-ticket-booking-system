import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestPgPool } from '../helpers/testDb.js';

const pool = createTestPgPool();

async function truncateAll(): Promise<void> {
  await pool.query('TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE');
}

async function seedUserAndEvent(overrides?: { seatsAvailable?: number; totalSeats?: number }) {
  const userId = randomUUID();
  const eventId = randomUUID();
  const seats = overrides?.seatsAvailable ?? 10;
  const total = overrides?.totalSeats ?? seats;

  await pool.query(
    `INSERT INTO users (id, name, email, "passwordHash", role, "createdAt", "updatedAt")
     VALUES ($1, 'Asha', $2, '$2a$10$abcdefghijklmnopqrstuv', 'USER', NOW(), NOW())`,
    [userId, `asha-${userId}@example.com`],
  );

  await pool.query(
    `INSERT INTO events (id, code, name, venue, category, "dateTime", "ticketPrice", "seatsAvailable", "totalSeats", "createdAt", "updatedAt")
     VALUES ($1, $2, 'Tech Conf', 'Main Hall', 'CONFERENCE', NOW() + interval '7 days', 100.00, $3, $4, NOW(), NOW())`,
    [eventId, `EV-${eventId.slice(0, 8).toUpperCase()}`, seats, total],
  );

  return { userId, eventId };
}

describe('Database constraints and migrations (DBC-01 to DBC-07)', () => {
  beforeEach(async () => {
    try {
      await truncateAll();
    } catch {
      // Allow individual tests to fail with meaningful DB schema errors in RED phase.
    }
  });

  afterAll(async () => {
    await pool.end();
  });

  it('DBC-05: runs on real PostgreSQL with expected tables, enums, and indexes', async () => {
    const versionRes = await pool.query<{ version: string }>('SELECT version()');
    expect(versionRes.rows[0]?.version).toMatch(/PostgreSQL/i);

    const tablesRes = await pool.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename IN ('users', 'events', 'bookings')`,
    );
    expect(tablesRes.rows.map((r) => r.tablename).sort()).toEqual(['bookings', 'events', 'users']);

    const enumsRes = await pool.query<{ typname: string }>(
      `SELECT typname FROM pg_type WHERE typname IN ('Role', 'EventCategory', 'BookingStatus')`,
    );
    expect(enumsRes.rows.map((r) => r.typname).sort()).toEqual([
      'BookingStatus',
      'EventCategory',
      'Role',
    ]);

    const indexesRes = await pool.query<{ indexname: string }>(
      `SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND tablename IN ('users', 'events', 'bookings')`,
    );
    const indexNames = indexesRes.rows.map((r) => r.indexname);
    expect(indexNames).toEqual(
      expect.arrayContaining([
        'users_email_key',
        'events_code_key',
        'events_dateTime_idx',
        'events_category_idx',
        'bookings_userId_bookedAt_idx',
        'bookings_eventId_idx',
      ]),
    );
  });

  it('DBC-01: enforces event CHECK constraints on seats and price', async () => {
    const validId = randomUUID();
    await pool.query(
      `INSERT INTO events (id, code, name, venue, category, "dateTime", "ticketPrice", "seatsAvailable", "totalSeats", "createdAt", "updatedAt")
       VALUES ($1, 'FREE-0', 'Free Meetup', 'Hall A', 'CONFERENCE', NOW() + interval '1 day', 0.00, 0, 0, NOW(), NOW())`,
      [validId],
    );

    await expect(
      pool.query(
        `INSERT INTO events (id, code, name, venue, category, "dateTime", "ticketPrice", "seatsAvailable", "totalSeats", "createdAt", "updatedAt")
         VALUES ($1, 'NEG-SEAT', 'Bad', 'Hall', 'CONCERT', NOW() + interval '1 day', 10.00, -1, 10, NOW(), NOW())`,
        [randomUUID()],
      ),
    ).rejects.toThrow();

    await expect(
      pool.query(
        `INSERT INTO events (id, code, name, venue, category, "dateTime", "ticketPrice", "seatsAvailable", "totalSeats", "createdAt", "updatedAt")
         VALUES ($1, 'NEG-PRICE', 'Bad', 'Hall', 'CONCERT', NOW() + interval '1 day', -0.01, 5, 5, NOW(), NOW())`,
        [randomUUID()],
      ),
    ).rejects.toThrow();

    await expect(
      pool.query(
        `INSERT INTO events (id, code, name, venue, category, "dateTime", "ticketPrice", "seatsAvailable", "totalSeats", "createdAt", "updatedAt")
         VALUES ($1, 'BAD-TOT', 'Bad', 'Hall', 'CONCERT', NOW() + interval '1 day', 10.00, 10, 5, NOW(), NOW())`,
        [randomUUID()],
      ),
    ).rejects.toThrow();

    await expect(
      pool.query(`UPDATE events SET "seatsAvailable" = 1 WHERE id = $1`, [validId]),
    ).rejects.toThrow();
  });

  it('DBC-02: enforces booking CHECK constraints on tickets, totalPrice, and cancelledAt', async () => {
    const { userId, eventId } = await seedUserAndEvent();

    // Valid CONFIRMED and CANCELLED rows succeed
    await pool.query(
      `INSERT INTO bookings (id, "userId", "eventId", tickets, "unitPrice", "totalPrice", status, "bookedAt", "cancelledAt", "updatedAt")
       VALUES ($1, $2, $3, 2, 100.00, 200.00, 'CONFIRMED', NOW(), NULL, NOW())`,
      [randomUUID(), userId, eventId],
    );
    await pool.query(
      `INSERT INTO bookings (id, "userId", "eventId", tickets, "unitPrice", "totalPrice", status, "bookedAt", "cancelledAt", "updatedAt")
       VALUES ($1, $2, $3, 1, 100.00, 100.00, 'CANCELLED', NOW(), NOW(), NOW())`,
      [randomUUID(), userId, eventId],
    );

    // tickets = 0 rejected
    await expect(
      pool.query(
        `INSERT INTO bookings (id, "userId", "eventId", tickets, "unitPrice", "totalPrice", status, "bookedAt", "cancelledAt", "updatedAt")
         VALUES ($1, $2, $3, 0, 100.00, 0.00, 'CONFIRMED', NOW(), NULL, NOW())`,
        [randomUUID(), userId, eventId],
      ),
    ).rejects.toThrow();

    // totalPrice mismatch rejected
    await expect(
      pool.query(
        `INSERT INTO bookings (id, "userId", "eventId", tickets, "unitPrice", "totalPrice", status, "bookedAt", "cancelledAt", "updatedAt")
         VALUES ($1, $2, $3, 2, 100.00, 150.00, 'CONFIRMED', NOW(), NULL, NOW())`,
        [randomUUID(), userId, eventId],
      ),
    ).rejects.toThrow();

    // CANCELLED with NULL cancelledAt rejected
    await expect(
      pool.query(
        `INSERT INTO bookings (id, "userId", "eventId", tickets, "unitPrice", "totalPrice", status, "bookedAt", "cancelledAt", "updatedAt")
         VALUES ($1, $2, $3, 1, 100.00, 100.00, 'CANCELLED', NOW(), NULL, NOW())`,
        [randomUUID(), userId, eventId],
      ),
    ).rejects.toThrow();

    // CONFIRMED with non-NULL cancelledAt rejected
    await expect(
      pool.query(
        `INSERT INTO bookings (id, "userId", "eventId", tickets, "unitPrice", "totalPrice", status, "bookedAt", "cancelledAt", "updatedAt")
         VALUES ($1, $2, $3, 1, 100.00, 100.00, 'CONFIRMED', NOW(), NOW(), NOW())`,
        [randomUUID(), userId, eventId],
      ),
    ).rejects.toThrow();
  });

  it('DBC-03: enforces unique and normalized uppercase event code', async () => {
    await pool.query(
      `INSERT INTO events (id, code, name, venue, category, "dateTime", "ticketPrice", "seatsAvailable", "totalSeats", "createdAt", "updatedAt")
       VALUES ($1, 'EV-100', 'Show', 'Hall', 'CONCERT', NOW() + interval '2 days', 50.00, 10, 10, NOW(), NOW())`,
      [randomUUID()],
    );

    await expect(
      pool.query(
        `INSERT INTO events (id, code, name, venue, category, "dateTime", "ticketPrice", "seatsAvailable", "totalSeats", "createdAt", "updatedAt")
         VALUES ($1, 'EV-100', 'Dup', 'Hall', 'CONCERT', NOW() + interval '2 days', 50.00, 10, 10, NOW(), NOW())`,
        [randomUUID()],
      ),
    ).rejects.toThrow();

    await expect(
      pool.query(
        `INSERT INTO events (id, code, name, venue, category, "dateTime", "ticketPrice", "seatsAvailable", "totalSeats", "createdAt", "updatedAt")
         VALUES ($1, 'ev-100', 'Lower', 'Hall', 'CONCERT', NOW() + interval '2 days', 50.00, 10, 10, NOW(), NOW())`,
        [randomUUID()],
      ),
    ).rejects.toThrow();

    await expect(
      pool.query(
        `INSERT INTO events (id, code, name, venue, category, "dateTime", "ticketPrice", "seatsAvailable", "totalSeats", "createdAt", "updatedAt")
         VALUES ($1, ' EV-100', 'Space', 'Hall', 'CONCERT', NOW() + interval '2 days', 50.00, 10, 10, NOW(), NOW())`,
        [randomUUID()],
      ),
    ).rejects.toThrow();

    const countRes = await pool.query<{ count: string }>('SELECT COUNT(*) FROM events');
    expect(Number(countRes.rows[0]?.count)).toBe(1);
  });

  it('DBC-04: foreign keys restrict deletion of users/events with bookings and reject orphans', async () => {
    const { userId, eventId } = await seedUserAndEvent();
    await pool.query(
      `INSERT INTO bookings (id, "userId", "eventId", tickets, "unitPrice", "totalPrice", status, "bookedAt", "cancelledAt", "updatedAt")
       VALUES ($1, $2, $3, 1, 100.00, 100.00, 'CANCELLED', NOW(), NOW(), NOW())`,
      [randomUUID(), userId, eventId],
    );

    await expect(pool.query('DELETE FROM events WHERE id = $1', [eventId])).rejects.toThrow();
    await expect(pool.query('DELETE FROM users WHERE id = $1', [userId])).rejects.toThrow();

    await expect(
      pool.query(
        `INSERT INTO bookings (id, "userId", "eventId", tickets, "unitPrice", "totalPrice", status, "bookedAt", "cancelledAt", "updatedAt")
         VALUES ($1, $2, $3, 1, 100.00, 100.00, 'CONFIRMED', NOW(), NULL, NOW())`,
        [randomUUID(), userId, randomUUID()],
      ),
    ).rejects.toThrow();

    await expect(
      pool.query(
        `INSERT INTO bookings (id, "userId", "eventId", tickets, "unitPrice", "totalPrice", status, "bookedAt", "cancelledAt", "updatedAt")
         VALUES ($1, $2, $3, 1, 100.00, 100.00, 'CONFIRMED', NOW(), NULL, NOW())`,
        [randomUUID(), randomUUID(), eventId],
      ),
    ).rejects.toThrow();
  });

  it('DBC-06: rejects invalid enums and unnormalized/duplicate emails at DB level', async () => {
    await expect(
      pool.query(
        `INSERT INTO events (id, code, name, venue, category, "dateTime", "ticketPrice", "seatsAvailable", "totalSeats", "createdAt", "updatedAt")
         VALUES ($1, 'BAD-CAT', 'Bad', 'Hall', 'festival', NOW() + interval '1 day', 10.00, 5, 5, NOW(), NOW())`,
        [randomUUID()],
      ),
    ).rejects.toThrow();

    await expect(
      pool.query(
        `INSERT INTO users (id, name, email, "passwordHash", role, "createdAt", "updatedAt")
         VALUES ($1, 'Owner', 'owner@example.com', 'hash', 'OWNER', NOW(), NOW())`,
        [randomUUID()],
      ),
    ).rejects.toThrow();

    const { userId, eventId } = await seedUserAndEvent();
    await expect(
      pool.query(
        `INSERT INTO bookings (id, "userId", "eventId", tickets, "unitPrice", "totalPrice", status, "bookedAt", "cancelledAt", "updatedAt")
         VALUES ($1, $2, $3, 1, 100.00, 100.00, 'PENDING', NOW(), NULL, NOW())`,
        [randomUUID(), userId, eventId],
      ),
    ).rejects.toThrow();

    await expect(
      pool.query(
        `INSERT INTO users (id, name, email, "passwordHash", role, "createdAt", "updatedAt")
         VALUES ($1, 'Upper', 'Upper@Example.com', 'hash', 'USER', NOW(), NOW())`,
        [randomUUID()],
      ),
    ).rejects.toThrow();

    await expect(
      pool.query(
        `INSERT INTO users (id, name, email, "passwordHash", role, "createdAt", "updatedAt")
         VALUES ($1, 'Spaced', ' spaced@example.com', 'hash', 'USER', NOW(), NOW())`,
        [randomUUID()],
      ),
    ).rejects.toThrow();
  });

  it('DBC-07: preserves exact decimals and UTC timestamps across non-UTC session timezones', async () => {
    const client = await pool.connect();
    try {
      await client.query("SET TIME ZONE 'Asia/Kolkata'");

      await client.query(
        `INSERT INTO events (id, code, name, venue, category, "dateTime", "ticketPrice", "seatsAvailable", "totalSeats", "createdAt", "updatedAt")
         VALUES ($1, 'DEC-1', 'Decimal', 'Hall', 'THEATRE', '2026-12-25T18:30:00+05:30', 19.99, 5, 5, NOW(), NOW()),
                ($2, 'DEC-2', 'Small', 'Hall', 'THEATRE', '2026-12-25T18:30:00+05:30', 0.10, 5, 5, NOW(), NOW()),
                ($3, 'DEC-3', 'Max', 'Hall', 'THEATRE', '2026-12-25T18:30:00+05:30', 99999999.99, 5, 5, NOW(), NOW())`,
        [randomUUID(), randomUUID(), randomUUID()],
      );

      const res = await client.query<{ code: string; ticketPrice: string; utcTime: Date }>(
        `SELECT code, "ticketPrice"::text AS "ticketPrice", "dateTime" AS "utcTime" FROM events ORDER BY code`,
      );

      expect(res.rows.map((r) => r.ticketPrice)).toEqual(['19.99', '0.10', '99999999.99']);
      expect(res.rows[0]?.utcTime.toISOString()).toBe('2026-12-25T13:00:00.000Z');

      await expect(
        client.query(
          `INSERT INTO events (id, code, name, venue, category, "dateTime", "ticketPrice", "seatsAvailable", "totalSeats", "createdAt", "updatedAt")
           VALUES ($1, 'OVER-1', 'Overflow', 'Hall', 'THEATRE', NOW() + interval '1 day', 100000000.00, 5, 5, NOW(), NOW())`,
          [randomUUID()],
        ),
      ).rejects.toThrow();
    } finally {
      client.release();
    }
  });
});
