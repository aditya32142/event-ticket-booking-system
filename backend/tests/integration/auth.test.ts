import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { truncateAllTables } from '../helpers/testDb.js';
import { createTestHarness } from '../helpers/testApp.js';
import { createTokenService } from '../../src/services/tokenService.js';

const { env, db, app } = createTestHarness();
const tokenService = createTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);

describe('Authentication API (AUTH-01 to AUTH-03, AUTH-07 to AUTH-13)', () => {
  beforeEach(async () => {
    await truncateAllTables(db.pool);
  });

  afterAll(async () => {
    await db.disconnect();
  });

  it('AUTH-01: registers a user with valid data and excludes password/hash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Asha',
      email: 'asha@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user).toMatchObject({
      name: 'Asha',
      email: 'asha@example.com',
      role: 'user',
    });
    expect(res.body.data.user.id).toBeTypeOf('string');
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('AUTH-02: stores bcrypt-hashed password in database', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Asha',
      email: 'asha@example.com',
      password: 'Password123!',
    });

    const userRow = await db.prisma.user.findUnique({ where: { email: 'asha@example.com' } });
    expect(userRow).not.toBeNull();
    expect(userRow!.passwordHash).not.toBe('Password123!');
    expect(await bcrypt.compare('Password123!', userRow!.passwordHash ?? '')).toBe(true);
  });

  it('AUTH-03: rejects duplicate email in different case with 409 EMAIL_TAKEN', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Asha',
      email: 'asha@example.com',
      password: 'Password123!',
    });

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Asha Two',
      email: 'ASHA@Example.com',
      password: 'Password123!',
    });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('EMAIL_TAKEN');
    expect(await db.prisma.user.count()).toBe(1);
  });

  it('AUTH-07: rejects registration when body includes role field', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Hacker',
      email: 'hacker@example.com',
      password: 'Password123!',
      role: 'admin',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await db.prisma.user.count()).toBe(0);
  });

  it('AUTH-08: rejects registration with missing name, email, or password', async () => {
    const noName = await request(app).post('/api/auth/register').send({
      email: 'asha@example.com',
      password: 'Password123!',
    });
    expect(noName.status).toBe(400);
    expect(noName.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'name' })]),
    );

    const noEmail = await request(app).post('/api/auth/register').send({
      name: 'Asha',
      password: 'Password123!',
    });
    expect(noEmail.status).toBe(400);
    expect(noEmail.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'email' })]),
    );

    const noPassword = await request(app).post('/api/auth/register').send({
      name: 'Asha',
      email: 'asha@example.com',
    });
    expect(noPassword.status).toBe(400);
    expect(noPassword.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'password' })]),
    );
  });

  it('AUTH-09: normalizes email on register and allows login with normalized address', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Asha',
      email: ' Asha@Example.com ',
      password: 'Password123!',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.email).toBe('asha@example.com');

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'asha@example.com',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.token).toBeTypeOf('string');
  });

  it('AUTH-10: login returns verified JWT with user id, role, and 24h expiry', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Asha',
      email: 'asha@example.com',
      password: 'Password123!',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'ASHA@example.com',
      password: 'Password123!',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user).toMatchObject({
      id: regRes.body.data.user.id,
      name: 'Asha',
      email: 'asha@example.com',
      role: 'user',
    });

    const claims = tokenService.verify(loginRes.body.data.token as string);
    expect(claims.sub).toBe(regRes.body.data.user.id);
    expect(claims.role).toBe('user');
    expect((claims.exp ?? 0) - (claims.iat ?? 0)).toBe(24 * 60 * 60);
  });

  it('AUTH-11 & AUTH-12: wrong password and unknown email return identical 401 INVALID_CREDENTIALS', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Asha',
      email: 'asha@example.com',
      password: 'Password123!',
    });

    const wrongPwd = await request(app).post('/api/auth/login').send({
      email: 'asha@example.com',
      password: 'WrongPassword!',
    });

    const unknownEmail = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'Password123!',
    });

    expect(wrongPwd.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPwd.body).toEqual(unknownEmail.body);
    expect(wrongPwd.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('AUTH-13: login with missing fields returns 400 VALIDATION_ERROR', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
