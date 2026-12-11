import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { getPrismaErrorCode } from '../db/prismaErrors.js';
import { AppError, NotFoundError } from '../domain/errors.js';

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

  const prismaCode = getPrismaErrorCode(err);
  if (prismaCode !== null) {
    if (prismaCode === 'P2002') {
      res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'A record with the same unique value already exists',
        },
      });
      return;
    }
    if (prismaCode === 'P2003') {
      res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'Operation violates a related record constraint',
        },
      });
      return;
    }
    if (prismaCode === 'P2025') {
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
