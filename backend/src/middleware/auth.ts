import type { RequestHandler } from 'express';
import { ForbiddenError, UnauthenticatedError } from '../domain/errors.js';
import type { TokenService, UserRole } from '../services/tokenService.js';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
}

/**
 * Verifies the Bearer JWT from the Authorization header and attaches `res.locals.user`.
 */
export function createAuthenticateMiddleware(tokenService: TokenService): RequestHandler {
  return (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthenticatedError('UNAUTHENTICATED', 'Authentication required');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthenticatedError('UNAUTHENTICATED', 'Authentication required');
    }

    const payload = tokenService.verify(token);
    res.locals.user = {
      id: payload.sub,
      role: payload.role,
    } satisfies AuthenticatedUser;
    next();
  };
}

/**
 * Enforces that the authenticated caller holds one of the permitted roles.
 */
export function authorize(...roles: UserRole[]): RequestHandler {
  return (_req, res, next) => {
    const user = res.locals.user as AuthenticatedUser | undefined;
    if (!user) {
      throw new UnauthenticatedError('UNAUTHENTICATED', 'Authentication required');
    }
    if (!roles.includes(user.role)) {
      throw new ForbiddenError('You do not have permission to perform this action');
    }
    next();
  };
}
