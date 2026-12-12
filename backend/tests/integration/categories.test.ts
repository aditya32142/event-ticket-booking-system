import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Pool } from 'pg';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';
import { createPrismaConnection } from '../../src/db/prisma.js';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { createTestPgPool, getTestDatabaseUrl, truncateAllTables } from '../helpers/testDb.js';

describe('Dynamic Category Management (/api/categories)', () => {
  let pool: Pool;
  let prisma: PrismaClient;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

  beforeAll(() => {
    const dbUrl = getTestDatabaseUrl();
    pool = createTestPgPool();
    prisma = createPrismaConnection(dbUrl).prisma;
    const env = parseEnv({
      ...process.env,
      DATABASE_URL: dbUrl,
      JWT_SECRET: 'test-secret-with-at-least-thirty-two-chars',
      NODE_ENV: 'test',
    });
    app = createApp({ env, prisma });
  });

  beforeEach(async () => {
    await truncateAllTables(pool);
    await prisma.category.deleteMany({
      where: { slug: { notIn: ['concert', 'conference', 'sports', 'theatre'] } },
    });

    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Asha', email: 'asha@example.com', password: 'Password123!' });
    const loginUser = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'Password123!' });
    userToken = loginUser.body.data.token as string;

    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Admin', email: 'admin@example.com', password: 'Password123!' });
    await prisma.user.update({ where: { email: 'admin@example.com' }, data: { role: 'ADMIN' } });
    const loginAdmin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'Password123!' });
    adminToken = loginAdmin.body.data.token as string;
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

  it('allows admin to create, update, toggle active, and safely delete/reassign categories', async () => {
    const publicBefore = await request(app).get('/api/categories');
    expect(publicBefore.status).toBe(200);
    expect(publicBefore.body.data).toHaveLength(4);

    // Non-admin blocked from admin category routes
    const forbidden = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Comedy' });
    expect(forbidden.status).toBe(403);

    // Create Comedy
    const created = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Comedy',
        description: 'Stand-up comedy, live comedy shows and entertainment.',
        imageUrl: '/images/categories/comedy.webp',
        isActive: true,
      });
    expect(created.status).toBe(201);
    const comedyId = created.body.data.id as string;
    expect(created.body.data.slug).toBe('comedy');

    // Appears in public active categories immediately
    const publicAfter = await request(app).get('/api/categories');
    expect((publicAfter.body.data as Array<{ slug: string }>).map((c) => c.slug)).toContain(
      'comedy',
    );

    // Update Comedy description/name
    const updated = await request(app)
      .put(`/api/categories/${comedyId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Comedy & Stand-up',
        description: 'Stand-up comedy, live comedy shows and entertainment.',
      });
    expect(updated.status).toBe(200);
    expect(updated.body.data.name).toBe('Comedy & Stand-up');

    // Create an event in Comedy
    const evtRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'CMD-1',
        name: 'Late Night Stand-up',
        venue: 'Comedy Club',
        category: 'comedy',
        dateTime: new Date(Date.now() + 86_400_000).toISOString(),
        ticketPrice: 499,
        seatsAvailable: 50,
      });
    expect(evtRes.status).toBe(201);

    // Cannot delete directly while events use it
    const blockedDelete = await request(app)
      .delete(`/api/categories/${comedyId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(blockedDelete.status).toBe(409);
    expect(blockedDelete.body.error.code).toBe('CATEGORY_HAS_EVENTS');

    // Deactivate hides from public list but keeps in admin list
    const deactivated = await request(app)
      .patch(`/api/categories/${comedyId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.data.isActive).toBe(false);

    const publicHidden = await request(app).get('/api/categories');
    expect((publicHidden.body.data as Array<{ slug: string }>).map((c) => c.slug)).not.toContain(
      'comedy',
    );

    const adminList = await request(app)
      .get('/api/categories/admin')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminList.status).toBe(200);
    expect((adminList.body.data as Array<{ slug: string }>).map((c) => c.slug)).toContain(
      'comedy',
    );

    // Delete with safe reassignment succeeds
    const reassignedDelete = await request(app)
      .delete(`/api/categories/${comedyId}?reassignTo=theatre`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(reassignedDelete.status).toBe(204);

    const movedEvent = await prisma.event.findUnique({ where: { code: 'CMD-1' } });
    expect(movedEvent?.category).toBe('theatre');

    // Error & edge-case coverage: duplicate slug, 404s, invalid reassignTo, unknown event category, upload-image
    const dupSlug = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Concert' });
    expect(dupSlug.status).toBe(409);

    const missingId = '00000000-0000-0000-0000-000000000099';
    expect(
      (
        await request(app)
          .put(`/api/categories/${missingId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ name: 'Missing' })
      ).status,
    ).toBe(404);
    expect(
      (
        await request(app)
          .patch(`/api/categories/${missingId}/status`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ isActive: false })
      ).status,
    ).toBe(404);
    expect(
      (
        await request(app)
          .delete(`/api/categories/${missingId}`)
          .set('Authorization', `Bearer ${adminToken}`)
      ).status,
    ).toBe(404);

    const unknownCatEvt = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'UNK-CAT1',
        name: 'Unknown Cat Show',
        venue: 'Hall',
        category: 'nonexistent-slug',
        dateTime: new Date(Date.now() + 86_400_000).toISOString(),
        ticketPrice: 100,
        seatsAvailable: 10,
      });
    expect(unknownCatEvt.status).toBe(400);

    const uploadRes = await request(app)
      .post('/api/events/upload-image')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        dataUrl:
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      });
    expect(uploadRes.status).toBe(200);
  });
});
