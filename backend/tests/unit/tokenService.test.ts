import { describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import { createTokenService } from '../../src/services/tokenService.js';
import { UnauthenticatedError } from '../../src/domain/errors.js';

const SECRET = 'unit-test-secret-at-least-32-characters-long';

describe('TokenService (AUTH-14)', () => {
  it('AUTH-14: signs and verifies a valid token with sub, role, and exp', () => {
    const tokens = createTokenService(SECRET, '24h');
    const token = tokens.sign({ sub: 'user-123', role: 'user' });

    const payload = tokens.verify(token);
    expect(payload.sub).toBe('user-123');
    expect(payload.role).toBe('user');
    expect(payload.exp).toBeDefined();
    expect(payload.iat).toBeDefined();
    expect((payload.exp ?? 0) - (payload.iat ?? 0)).toBe(24 * 60 * 60);
  });

  it('AUTH-14: throws TOKEN_EXPIRED for expired tokens', () => {
    const expiredService = createTokenService(SECRET, '-1s');
    const token = expiredService.sign({ sub: 'user-123', role: 'user' });

    expect(() => expiredService.verify(token)).toThrow(UnauthenticatedError);
    try {
      expiredService.verify(token);
    } catch (err) {
      expect(err).toBeInstanceOf(UnauthenticatedError);
      expect((err as UnauthenticatedError).code).toBe('TOKEN_EXPIRED');
    }
  });

  it('AUTH-14: throws UNAUTHENTICATED for tampered or wrong-secret tokens', () => {
    const serviceA = createTokenService(SECRET, '24h');
    const serviceB = createTokenService('different-secret-at-least-32-chars-long', '24h');
    const token = serviceA.sign({ sub: 'user-123', role: 'admin' });
    const tampered = `${token.slice(0, -4)}xxxx`;

    expect(() => serviceA.verify(tampered)).toThrow(UnauthenticatedError);
    expect(() => serviceB.verify(token)).toThrow(UnauthenticatedError);

    try {
      serviceB.verify(token);
    } catch (err) {
      expect((err as UnauthenticatedError).code).toBe('UNAUTHENTICATED');
    }

    const badRoleToken = jwt.sign({ role: 'superadmin' }, SECRET, { subject: 'u1' });
    expect(() => serviceA.verify(badRoleToken)).toThrow(UnauthenticatedError);

    const stringPayloadToken = jwt.sign('plain-string', SECRET);
    expect(() => serviceA.verify(stringPayloadToken)).toThrow(UnauthenticatedError);
  });
});
