import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { truncateAllTables } from '../helpers/testDb.js';
import { createTestHarness } from '../helpers/testApp.js';
import { createTokenService } from '../../src/services/tokenService.js';

const { env, db, app } = createTestHarness();
const tokenService = createTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);

const protectedRoutes: Array<{ method: 'get' | 'post' | 'put' | 'delete'; path: string }> = [
  { method: 'post', path: '/api/events' },
  { method: 'get', path: '/api/events' },
  { method: 'get', path: '/api/events/search' },
  { method: 'put', path: `/api/events/${randomUUID()}` },
  { method: 'delete', path: `/api/events/${randomUUID()}` },
  { method: 'post', path: `/api/events/${randomUUID()}/book` },
  { method: 'post', path: `/api/events/${randomUUID()}/add-seats` },
  { method: 'get', path: '/api/bookings/me' },
  { method: 'post', path: `/api/bookings/${randomUUID()}/cancel` },
];

describe('Authorization & Auth Middleware (AUTHZ-01 to AUTHZ-04, AUTHZ-06, AUTHZ-07, AUTHZ-10)', () => {
  beforeEach(async () => {
    await truncateAllTables(db.pool);
  });

  afterAll(async () => {
    await db.disconnect();
  });

  it('AUTHZ-01: returns 401 UNAUTHENTICATED when no token is provided on all 9 protected routes', async () => {
    for (const route of protectedRoutes) {
      const res = await request(app)[route.method](route.path);
      expect(res.status, `${route.method.toUpperCase()} ${route.path}`).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHENTICATED');
    }
  });

  it('AUTHZ-02: rejects malformed Authorization headers with 401', async () => {
    for (const header of ['Token abc', 'Bearer', 'Bearer a.b']) {
      const res = await request(app).get('/api/events').set('Authorization', header);
      expect(res.status, `header=${header}`).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHENTICATED');
    }
  });

  it('AUTHZ-03: rejects expired token with 401 TOKEN_EXPIRED', async () => {
    const expiredService = createTokenService(env.JWT_SECRET, '-1s');
    const token = expiredService.sign({ sub: randomUUID(), role: 'user' });

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('AUTHZ-04: rejects forged token signed with another secret with 401', async () => {
    const forgedService = createTokenService('wrong-secret-at-least-32-characters-long', '24h');
    const token = forgedService.sign({ sub: randomUUID(), role: 'admin' });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(res.status).toBe(401);
    expect(await db.prisma.event.count()).toBe(0);
  });

  it('AUTHZ-06: user role cannot create events (403 FORBIDDEN)', async () => {
    const userToken = tokenService.sign({ sub: randomUUID(), role: 'user' });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({});

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(await db.prisma.event.count()).toBe(0);
  });

  it('AUTHZ-07: user role cannot update, delete, or add seats (403 FORBIDDEN)', async () => {
    const userToken = tokenService.sign({ sub: randomUUID(), role: 'user' });
    const eventId = randomUUID();

    const putRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({});
    expect(putRes.status).toBe(403);
    expect(putRes.body.error.code).toBe('FORBIDDEN');

    const delRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(delRes.status).toBe(403);
    expect(delRes.body.error.code).toBe('FORBIDDEN');

    const seatsRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 10 });
    expect(seatsRes.status).toBe(403);
    expect(seatsRes.body.error.code).toBe('FORBIDDEN');
  });

  it('AUTHZ-10: tampering with role claim in JWT payload fails signature check with 401', async () => {
    const userToken = tokenService.sign({ sub: randomUUID(), role: 'user' });
    const [header, _payload, signature] = userToken.split('.');
    const forgedPayload = Buffer.from(
      JSON.stringify({ sub: randomUUID(), role: 'admin', iat: Math.floor(Date.now() / 1000) }),
    ).toString('base64url');
    const tamperedToken = `${header}.${forgedPayload}.${signature}`;

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${tamperedToken}`)
      .send({});

    expect(res.status).toBe(401);
  });
});
