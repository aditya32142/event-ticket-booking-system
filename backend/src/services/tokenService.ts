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
 * JWT token service stub; throws until GREEN implementation.
 */
export function createTokenService(_secret: string, _expiresIn: string): TokenService {
  return {
    sign() {
      throw new Error('TokenService.sign not implemented');
    },
    verify() {
      throw new Error('TokenService.verify not implemented');
    },
  };
}
