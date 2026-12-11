import type { RequestHandler } from 'express';
import type { TokenService, UserRole } from '../services/tokenService.js';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
}

/**
 * Authentication middleware stub; passes through until GREEN implementation.
 */
export function createAuthenticateMiddleware(_tokenService: TokenService): RequestHandler {
  return (_req, _res, next) => {
    next();
  };
}

/**
 * Role authorization middleware stub; passes through until GREEN implementation.
 */
export function authorize(..._roles: UserRole[]): RequestHandler {
  return (_req, _res, next) => {
    next();
  };
}
