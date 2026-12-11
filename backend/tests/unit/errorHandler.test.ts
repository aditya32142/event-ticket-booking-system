import { describe, expect, it } from 'vitest';
import request from 'supertest';
import express from 'express';
import { z } from 'zod';
import { ConflictError } from '../../src/domain/errors.js';
import { errorHandler } from '../../src/middleware/errorHandler.js';

function createTestApp() {
  const app = express();
  app.get('/app-error', () => {
    throw new ConflictError('EVENT_CODE_TAKEN', 'Event code already exists');
  });
  app.get('/zod-error', () => {
    z.object({ email: z.string().email() }).parse({ email: 'bad' });
  });
  app.get('/prisma-unique', () => {
    const err = Object.assign(new Error('Unique constraint'), { code: 'P2002', meta: { target: ['code'] } });
    throw err;
  });
  app.get('/unexpected', () => {
    throw new Error('secret database password leaked');
  });
  app.use(errorHandler);
  return app;
}

describe('errorHandler', () => {
  it('formats AppError into the standard error envelope', async () => {
    const res = await request(createTestApp()).get('/app-error');
    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: {
        code: 'EVENT_CODE_TAKEN',
        message: 'Event code already exists',
      },
    });
  });

  it('formats ZodError as 400 VALIDATION_ERROR with per-field details', async () => {
    const res = await request(createTestApp()).get('/zod-error');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'email' })]),
    );
  });

  it('translates Prisma P2002 unique violations into 409 CONFLICT', async () => {
    const res = await request(createTestApp()).get('/prisma-unique');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('hides internal details on unexpected 500 errors', async () => {
    const res = await request(createTestApp()).get('/unexpected');
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(res.body.error.message).not.toContain('secret database password');
  });
});
