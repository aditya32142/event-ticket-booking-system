import 'dotenv/config';
import { parseEnv } from './config/env.js';
import { createApp } from './app.js';
import { createPrismaConnection } from './db/prisma.js';

const env = parseEnv(process.env);
const db = createPrismaConnection(env.DATABASE_URL);

const app = createApp({
  env,
  prisma: db.prisma,
  checkReadiness: async () => {
    try {
      await db.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  },
});

const server = app.listen(env.PORT, () => {
  console.log(`Server listening on port ${env.PORT}`);
});

async function shutdown(): Promise<void> {
  server.close();
  await db.disconnect();
}

process.on('SIGTERM', () => {
  void shutdown();
});
process.on('SIGINT', () => {
  void shutdown();
});
