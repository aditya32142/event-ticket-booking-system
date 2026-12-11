import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

export interface DatabaseConnection {
  pool: Pool;
  prisma: PrismaClient;
  disconnect(): Promise<void>;
}

/**
 * Creates a pooled PostgreSQL connection and Prisma 7 client using the pg driver adapter.
 * Pool size (25) and connectionTimeoutMillis (15s) allow 100+ concurrent booking requests
 * to serialize cleanly without hitting PostgreSQL max_connections or premature timeouts.
 */
export function createPrismaConnection(connectionString: string): DatabaseConnection {
  const pool = new Pool({
    connectionString,
    max: 25,
    connectionTimeoutMillis: 15_000,
  });

  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  return {
    pool,
    prisma,
    async disconnect() {
      await prisma.$disconnect();
      await pool.end();
    },
  };
}
