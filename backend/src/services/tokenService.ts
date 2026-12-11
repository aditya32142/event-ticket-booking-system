import jwt, { type SignOptions } from 'jsonwebtoken';
import { UnauthenticatedError } from '../domain/errors.js';

export type UserRole = 'user' | 'admin';

export interface TokenPayload {
  sub: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export interface TokenService {
  sign(payload: { sub: string; role: UserRole }): string;
  verify(token: string): TokenPayload;
}

/**
 * HS256 JWT token service issuing and verifying session tokens.
 */
export function createTokenService(secret: string, expiresIn: string): TokenService {
  return {
    sign(payload) {
      return jwt.sign({ role: payload.role }, secret, {
        algorithm: 'HS256',
        subject: payload.sub,
        expiresIn: expiresIn as SignOptions['expiresIn'],
      });
    },
    verify(token) {
      try {
        const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
        if (typeof decoded === 'string' || typeof decoded.sub !== 'string') {
          throw new UnauthenticatedError('UNAUTHENTICATED', 'Invalid token payload');
        }
        const role = (decoded as { role?: unknown }).role;
        if (role !== 'user' && role !== 'admin') {
          throw new UnauthenticatedError('UNAUTHENTICATED', 'Invalid token role claim');
        }
        return {
          sub: decoded.sub,
          role,
          iat: decoded.iat,
          exp: decoded.exp,
        };
      } catch (err) {
        if (err instanceof UnauthenticatedError) {
          throw err;
        }
        if (err instanceof jwt.TokenExpiredError) {
          throw new UnauthenticatedError('TOKEN_EXPIRED', 'Token has expired');
        }
        throw new UnauthenticatedError('UNAUTHENTICATED', 'Invalid or malformed token');
      }
    },
  };
}
