import type { ErrorRequestHandler } from 'express';

/**
 * Central Express error middleware. Stub intentionally delegates until GREEN step.
 */
export const errorHandler: ErrorRequestHandler = (_err, _req, res, _next) => {
  res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'Error handler stub' } });
};
