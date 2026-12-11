import { expect } from 'vitest';
import type { Pool } from 'pg';

/**
 * Verifies all five data-consistency invariants (Section 7.9, I1 to I5)
 * across every event and booking row in PostgreSQL.
 */
export async function assertAllInvariants(pool: Pool): Promise<void> {
  // I1 & I2: 0 <= seatsAvailable <= totalSeats AND totalSeats - seatsAvailable = SUM(confirmed tickets)
  const eventAudit = await pool.query<{
    id: string;
    code: string;
    seatsAvailable: number;
    totalSeats: number;
    confirmedSum: string;
  }>(`
    SELECT
      e."id",
      e."code",
      e."seatsAvailable",
      e."totalSeats",
      COALESCE(SUM(b."tickets") FILTER (WHERE b."status" = 'CONFIRMED'), 0) AS "confirmedSum"
    FROM "events" e
    LEFT JOIN "bookings" b ON b."eventId" = e."id"
    GROUP BY e."id", e."code", e."seatsAvailable", e."totalSeats"
  `);

  for (const row of eventAudit.rows) {
    expect(row.seatsAvailable, `${row.code} I1 non-negative`).toBeGreaterThanOrEqual(0);
    expect(row.seatsAvailable, `${row.code} I1 <= totalSeats`).toBeLessThanOrEqual(row.totalSeats);
    expect(
      row.totalSeats - row.seatsAvailable,
      `${row.code} I2 seat conservation`,
    ).toBe(Number(row.confirmedSum));
  }

  // I3 & I4: exact totalPrice and cancelledAt consistency
  const badBookings = await pool.query<{ id: string }>(`
    SELECT "id"
    FROM "bookings"
    WHERE "totalPrice" <> "unitPrice" * "tickets"
       OR ("status" = 'CANCELLED' AND "cancelledAt" IS NULL)
       OR ("status" = 'CONFIRMED' AND "cancelledAt" IS NOT NULL)
  `);
  expect(badBookings.rows, 'I3/I4 booking row consistency').toEqual([]);

  // I5: no orphaned bookings
  const orphans = await pool.query<{ id: string }>(`
    SELECT b."id"
    FROM "bookings" b
    LEFT JOIN "users" u ON u."id" = b."userId"
    LEFT JOIN "events" e ON e."id" = b."eventId"
    WHERE u."id" IS NULL OR e."id" IS NULL
  `);
  expect(orphans.rows, 'I5 foreign key integrity').toEqual([]);
}
