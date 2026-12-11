import express, { type Express } from 'express';
import type { Clock } from './domain/clock.js';
import type { Env } from './config/env.js';

export interface AppDependencies {
  env: Env;
  clock?: Clock;
  checkReadiness?: () => Promise<boolean>;
}

/**
 * Express application factory. Stub intentionally returns an empty app until GREEN step.
 */
export function createApp(_deps: AppDependencies): Express {
  return express();
}
