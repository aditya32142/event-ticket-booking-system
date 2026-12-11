import 'dotenv/config';
import { Pool } from 'pg';

export function getTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error('TEST_DATABASE_URL or DATABASE_URL must be set for integration tests');
  }
  return url;
}

export function createTestPgPool(): Pool {
  return new Pool({
    connectionString: getTestDatabaseUrl(),
    max: 10,
    connectionTimeoutMillis: 10_000,
  });
}
