export interface Env {
  DATABASE_URL: string;
  DIRECT_URL?: string;
  TEST_DATABASE_URL?: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  CORS_ORIGIN: string;
  NODE_ENV: 'development' | 'test' | 'production';
  LOG_LEVEL: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';
  PORT: number;
}

/**
 * Validates raw environment variables against the application configuration schema.
 * Stub intentionally throws until implemented in the GREEN step.
 */
export function parseEnv(_raw: Record<string, string | undefined>): Env {
  throw new Error('parseEnv not implemented');
}
