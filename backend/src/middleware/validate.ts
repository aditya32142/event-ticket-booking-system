import type { RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';

/**
 * Validates `req.body` against a Zod schema and stores the parsed value on `res.locals.body`.
 */
export function validateBody(schema: ZodTypeAny): RequestHandler {
  return (req, res, next) => {
    const raw: unknown = req.body === undefined ? {} : req.body;
    const parsed: unknown = schema.parse(raw);
    res.locals.body = parsed;
    next();
  };
}

/**
 * Validates `req.query` against a Zod schema and stores the parsed value on `res.locals.query`.
 */
export function validateQuery(schema: ZodTypeAny): RequestHandler {
  return (req, res, next) => {
    const parsed: unknown = schema.parse(req.query);
    res.locals.query = parsed;
    next();
  };
}

/**
 * Validates `req.params` against a Zod schema and stores the parsed value on `res.locals.params`.
 */
export function validateParams(schema: ZodTypeAny): RequestHandler {
  return (req, res, next) => {
    const parsed: unknown = schema.parse(req.params);
    res.locals.params = parsed;
    next();
  };
}
