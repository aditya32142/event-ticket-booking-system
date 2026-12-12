import 'dotenv/config';
import { Pool } from 'pg';

/**
 * Resolves the integration test database URL, preferring TEST_DATABASE_URL.
 */
export function getTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error('TEST_DATABASE_URL or DATABASE_URL must be set for integration tests');
  }
  return url;
}

/**
 * Creates a pg Pool bound to the isolated integration test database.
 */
export function createTestPgPool(maxConnections = 10): Pool {
  return new Pool({
    connectionString: getTestDatabaseUrl(),
    max: maxConnections,
    connectionTimeoutMillis: 15_000,
  });
}

/**
 * Clears all application tables between integration tests while preserving schema.
 */
export async function truncateAllTables(pool: Pool): Promise<void> {
  await pool.query(
    'TRUNCATE TABLE booking_tickets, event_seats, event_seat_categories, notifications, event_follows, organizer_follows, password_reset_tokens, bookings, events, users RESTART IDENTITY CASCADE',
  );
}
