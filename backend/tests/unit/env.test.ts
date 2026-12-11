import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env.js';

const validRawEnv = {
  DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/event_booking',
  JWT_SECRET: 'super-secret-jwt-key-at-least-32-characters',
  JWT_EXPIRES_IN: '24h',
  CORS_ORIGIN: 'http://localhost:5173',
  NODE_ENV: 'development',
  LOG_LEVEL: 'info',
  PORT: '3000',
};

describe('parseEnv', () => {
  it('parses a valid development environment and applies numeric PORT coercion', () => {
    const env = parseEnv(validRawEnv);

    expect(env.DATABASE_URL).toBe(validRawEnv.DATABASE_URL);
    expect(env.PORT).toBe(3000);
    expect(env.NODE_ENV).toBe('development');
    expect(env.JWT_EXPIRES_IN).toBe('24h');
  });

  it('rejects missing DATABASE_URL', () => {
    const { DATABASE_URL: _, ...withoutDb } = validRawEnv;
    expect(() => parseEnv(withoutDb)).toThrow(/DATABASE_URL/);
  });

  it('rejects missing or weak JWT_SECRET in production', () => {
    expect(() =>
      parseEnv({
        ...validRawEnv,
        NODE_ENV: 'production',
        JWT_SECRET: 'short',
      }),
    ).toThrow(/JWT_SECRET/);
  });

  it('defaults PORT to 3000 and JWT_EXPIRES_IN to 24h when omitted', () => {
    const { PORT: _p, JWT_EXPIRES_IN: _j, ...minimal } = validRawEnv;
    const env = parseEnv(minimal);

    expect(env.PORT).toBe(3000);
    expect(env.JWT_EXPIRES_IN).toBe('24h');
  });
});
