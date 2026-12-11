import { parseEnv, type Env } from '../../src/config/env.js';
import { createPrismaConnection, type DatabaseConnection } from '../../src/db/prisma.js';
import { createApp } from '../../src/app.js';
import type { Clock } from '../../src/domain/clock.js';
import { getTestDatabaseUrl } from './testDb.js';

export function createTestEnv(): Env {
  return parseEnv({
    DATABASE_URL: getTestDatabaseUrl(),
    JWT_SECRET: 'integration-test-jwt-secret-at-least-32-chars',
    JWT_EXPIRES_IN: '24h',
    CORS_ORIGIN: 'http://localhost:5173',
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    PORT: '3000',
  });
}

export function createTestHarness(clock?: Clock): {
  env: Env;
  db: DatabaseConnection;
  app: ReturnType<typeof createApp>;
} {
  const env = createTestEnv();
  const db = createPrismaConnection(env.DATABASE_URL);
  const app = createApp({ env, prisma: db.prisma, clock });
  return { env, db, app };
}
