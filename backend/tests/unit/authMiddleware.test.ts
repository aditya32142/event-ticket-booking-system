import { describe, expect, it } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { authorize, type AuthenticatedUser } from '../../src/middleware/auth.js';
import { ForbiddenError, UnauthenticatedError } from '../../src/domain/errors.js';

function runAuthorize(user: AuthenticatedUser | undefined, ...roles: Array<'user' | 'admin'>) {
  const middleware = authorize(...roles);
  const req = {} as Request;
  const res = { locals: user ? { user } : {} } as unknown as Response;
  let nextCalled = false;
  let capturedErr: unknown;
  const next: NextFunction = (err?: unknown) => {
    nextCalled = true;
    capturedErr = err;
  };

  try {
    middleware(req, res, next);
    return { nextCalled, err: capturedErr };
  } catch (err) {
    return { nextCalled: false, err };
  }
}

describe('authorize middleware (AUTHZ-09)', () => {
  it('AUTHZ-09: allows admin role when admin is required', () => {
    const result = runAuthorize({ id: 'u1', role: 'admin' }, 'admin');
    expect(result.nextCalled).toBe(true);
    expect(result.err).toBeUndefined();
  });

  it('AUTHZ-09: throws ForbiddenError when user lacks required role', () => {
    const result = runAuthorize({ id: 'u2', role: 'user' }, 'admin');
    expect(result.err).toBeInstanceOf(ForbiddenError);
  });

  it('AUTHZ-09: throws UnauthenticatedError when no user is attached', () => {
    const result = runAuthorize(undefined, 'admin');
    expect(result.err).toBeInstanceOf(UnauthenticatedError);
  });
});
