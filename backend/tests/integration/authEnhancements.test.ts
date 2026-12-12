import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createPrismaConnection } from '../../src/db/prisma.js';
import type { Clock } from '../../src/domain/clock.js';
import { createTestEnv } from '../helpers/testApp.js';
import { truncateAllTables } from '../helpers/testDb.js';

describe('Authentication Enhancements (Google OAuth, Forgot & Reset Password)', () => {
  const baseEnv = createTestEnv();
  const db = createPrismaConnection(baseEnv.DATABASE_URL);

  beforeEach(async () => {
    await truncateAllTables(db.pool);
  });

  afterAll(async () => {
    await db.disconnect();
  });

  it('exposes auth provider config publicly via GET /api/auth/config', async () => {
    const app = createApp({
      env: { ...baseEnv, GOOGLE_CLIENT_ID: 'test-google-client-id.apps.googleusercontent.com' },
      prisma: db.prisma,
    });

    const res = await request(app).get('/api/auth/config');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      googleClientId: 'test-google-client-id.apps.googleusercontent.com',
      emailResetEnabled: false,
    });
  });

  it('registers and signs in a Google user via POST /api/auth/google and blocks password login when passwordHash is null', async () => {
    const app = createApp({
      env: { ...baseEnv, GOOGLE_CLIENT_ID: 'google-client-id' },
      prisma: db.prisma,
      googleVerifierOverride: {
        isConfigured: () => true,
        verifyIdToken(credential: string) {
          expect(credential).toBe('valid-google-id-token');
          return Promise.resolve({
            googleId: 'google-sub-123',
            email: 'priya@example.com',
            name: 'Priya Nair',
            emailVerified: true,
          });
        },
      },
    });

    const first = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'valid-google-id-token', intent: 'signup' });
    expect(first.status).toBe(200);
    expect(first.body.data.token).toBeTypeOf('string');
    expect(first.body.data.user).toMatchObject({
      email: 'priya@example.com',
      name: 'Priya Nair',
      role: 'user',
    });

    // Re-attempting signup with same Google account returns 409 ACCOUNT_ALREADY_EXISTS
    const dupSignup = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'valid-google-id-token', intent: 'signup' });
    expect(dupSignup.status).toBe(409);
    expect(dupSignup.body.error).toMatchObject({
      code: 'ACCOUNT_ALREADY_EXISTS',
      message: 'An account with this Google account already exists. Please log in instead.',
    });

    // Second login from Login page reuses same user row normally
    const second = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'valid-google-id-token', intent: 'login' });
    expect(second.status).toBe(200);
    expect(second.body.data.user.id).toBe(first.body.data.user.id);
    expect(await db.prisma.user.count()).toBe(1);

    // Password login fails cleanly with identical 401 INVALID_CREDENTIALS
    const pwdLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'priya@example.com', password: 'SomePassword123!' });
    expect(pwdLogin.status).toBe(401);
    expect(pwdLogin.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('completes forgot-password -> reset-password flow with expiry and single-use enforcement', async () => {
    let currentTime = new Date('2026-12-12T10:00:00.000Z');
    const clock: Clock = { now: () => currentTime };
    const sentEmails: Array<{ to: string; name: string; resetUrl: string }> = [];

    const app = createApp({
      env: { ...baseEnv, FRONTEND_URL: 'https://geteventix.vercel.app' },
      prisma: db.prisma,
      clock,
      emailServiceOverride: {
        isConfigured: () => true,
        sendPasswordResetEmail(msg) {
          sentEmails.push(msg);
          return Promise.resolve();
        },
      },
    });

    await request(app).post('/api/auth/register').send({
      name: 'Asha',
      email: 'asha@example.com',
      password: 'OldPassword123!',
    });

    // Unknown email still returns 200 without sending email (anti-enumeration)
    const unknownRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'nobody@example.com' });
    expect(unknownRes.status).toBe(200);
    expect(sentEmails).toHaveLength(0);

    // Known email generates token and dispatches reset link
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'asha@example.com' });
    expect(forgotRes.status).toBe(200);
    expect(sentEmails).toHaveLength(1);
    const resetUrl = new URL(sentEmails[0]!.resetUrl);
    const rawToken = resetUrl.searchParams.get('token');
    expect(rawToken).toBeTruthy();

    // Expired token (> 30 min later) is rejected
    currentTime = new Date('2026-12-12T10:31:00.000Z');
    const expiredRes = await request(app).post('/api/auth/reset-password').send({
      token: rawToken,
      password: 'NewPassword123!',
    });
    expect(expiredRes.status).toBe(400);

    // Request a fresh token and reset within window
    await request(app).post('/api/auth/forgot-password').send({ email: 'asha@example.com' });
    const freshToken = new URL(sentEmails[1]!.resetUrl).searchParams.get('token')!;
    currentTime = new Date('2026-12-12T10:40:00.000Z');

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      token: freshToken,
      password: 'NewPassword123!',
    });
    expect(resetRes.status).toBe(200);

    // Reusing the same token fails
    const reuseRes = await request(app).post('/api/auth/reset-password').send({
      token: freshToken,
      password: 'AnotherPassword123!',
    });
    expect(reuseRes.status).toBe(400);

    // Old password rejected, new password works
    const oldLogin = await request(app).post('/api/auth/login').send({
      email: 'asha@example.com',
      password: 'OldPassword123!',
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/auth/login').send({
      email: 'asha@example.com',
      password: 'NewPassword123!',
    });
    expect(newLogin.status).toBe(200);
  });

  it('updates optional username and avatar via PATCH /api/auth/profile and enforces unique username', async () => {
    const app = createApp({ env: baseEnv, prisma: db.prisma });
    await request(app).post('/api/auth/register').send({
      name: 'Asha Sharma',
      email: 'asha@example.com',
      password: 'Password123!',
    });
    await request(app).post('/api/auth/register').send({
      name: 'Ben Rao',
      email: 'ben@example.com',
      password: 'Password123!',
    });

    const ashaLogin = await request(app).post('/api/auth/login').send({
      email: 'asha@example.com',
      password: 'Password123!',
    });
    const benLogin = await request(app).post('/api/auth/login').send({
      email: 'ben@example.com',
      password: 'Password123!',
    });

    const patchRes = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${ashaLogin.body.data.token}`)
      .send({ username: 'asha_live', avatarUrl: 'data:image/png;base64,iVBORw0KGgo=' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.user).toMatchObject({
      name: 'Asha Sharma',
      email: 'asha@example.com',
      username: 'asha_live',
      avatarUrl: 'data:image/png;base64,iVBORw0KGgo=',
    });

    const dupRes = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${benLogin.body.data.token}`)
      .send({ username: 'asha_live' });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('USERNAME_TAKEN');

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${ashaLogin.body.data.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.username).toBe('asha_live');
  });

  it('signs in immediately via POST /api/auth/demo for both user and admin roles', async () => {
    const app = createApp({ env: baseEnv, prisma: db.prisma });

    const cust = await request(app).post('/api/auth/demo').send({ role: 'user' });
    expect(cust.status).toBe(200);
    expect(cust.body.data.user).toMatchObject({
      email: 'demo.customer@eventix.app',
      role: 'user',
    });

    const adm = await request(app).post('/api/auth/demo').send({ role: 'admin' });
    expect(adm.status).toBe(200);
    expect(adm.body.data.user).toMatchObject({
      email: 'demo.admin@eventix.app',
      role: 'admin',
    });
  });
});
