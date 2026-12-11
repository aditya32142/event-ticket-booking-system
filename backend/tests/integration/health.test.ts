import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';

const testEnv = parseEnv({
  DATABASE_URL: 'postgresql://postgres:postgres@localhost:5434/event_booking_test',
  JWT_SECRET: 'test-jwt-secret-at-least-32-characters-long',
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
});

describe('Health and skeleton routes (AUTHZ-11)', () => {
  it('AUTHZ-11: GET /api/health returns 200 ok without a token', async () => {
    const app = createApp({ env: testEnv });
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { status: 'ok' } });
  });

  it('GET /api/health/ready returns 200 when ready and 503 when check fails', async () => {
    const okApp = createApp({ env: testEnv, checkReadiness: () => Promise.resolve(true) });
    const okRes = await request(okApp).get('/api/health/ready');
    expect(okRes.status).toBe(200);
    expect(okRes.body).toEqual({ data: { status: 'ready' } });

    const downApp = createApp({ env: testEnv, checkReadiness: () => Promise.resolve(false) });
    const downRes = await request(downApp).get('/api/health/ready');
    expect(downRes.status).toBe(503);
    expect(downRes.body.error.code).toBe('SERVICE_UNAVAILABLE');
  });

  it('returns 404 NOT_FOUND in standard envelope for unknown routes', async () => {
    const app = createApp({ env: testEnv });
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
