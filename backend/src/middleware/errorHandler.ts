import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError, NotFoundError } from '../domain/errors.js';

interface PrismaLikeError {
  code?: string;
  meta?: { target?: unknown };
}

function isPrismaLikeError(err: unknown): err is PrismaLikeError {
  if (typeof err !== 'object' || err === null || !('code' in err)) {
    return false;
  }
  const maybeCode = (err as { code?: unknown }).code;
  return typeof maybeCode === 'string' && maybeCode.startsWith('P');
}

function isMalformedJsonError(err: unknown): boolean {
  return err instanceof SyntaxError && 'status' in err && err.status === 400;
}

/**
 * Translates unmatched routes into a standard 404 JSON envelope.
 */
export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new NotFoundError('NOT_FOUND', 'Route not found'));
};

/**
 * Central Express error handler mapping domain, validation, and database errors
 * into the single API error envelope `{ error: { code, message, details? } }`.
 */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details,
      },
    });
    return;
  }

  if (isMalformedJsonError(err)) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Malformed JSON request body',
      },
    });
    return;
  }

  if (isPrismaLikeError(err)) {
    if (err.code === 'P2002') {
      res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'A record with the same unique value already exists',
        },
      });
      return;
    }
    if (err.code === 'P2003') {
      res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'Operation violates a related record constraint',
        },
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Requested record was not found',
        },
      });
      return;
    }
  }

  const requestId = typeof req.id === 'string' ? req.id : undefined;
  req.log?.error({ err, requestId }, 'Unhandled request error');

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: requestId
        ? `An unexpected error occurred (requestId: ${requestId})`
        : 'An unexpected error occurred',
    },
  });
};
