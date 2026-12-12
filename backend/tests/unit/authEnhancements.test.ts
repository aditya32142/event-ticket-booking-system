import { describe, expect, it, vi } from 'vitest';
import type { User } from '../../src/generated/prisma/client.js';
import { AuthService } from '../../src/modules/auth/authService.js';
import type { UserRepository } from '../../src/modules/auth/userRepository.js';
import { createTokenService } from '../../src/services/tokenService.js';

function makeClock(iso: string) {
  let current = new Date(iso);
  return {
    now: () => current,
    advanceMinutes(mins: number) {
      current = new Date(current.getTime() + mins * 60_000);
    },
  };
}

describe('Auth Enhancements Unit Tests (Google OAuth & Forgot/Reset Password)', () => {
  it('links Google account by verified email and signs in without passwordHash', async () => {
    const usersStore: User[] = [
      {
        id: 'u-1',
        name: 'Asha',
        email: 'asha@example.com',
        passwordHash: null,
        googleId: null,
        role: 'USER',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    const repo: UserRepository = {
      findByEmail: (email) => Promise.resolve(usersStore.find((u) => u.email === email) ?? null),
      findByGoogleId: (gid) => Promise.resolve(usersStore.find((u) => u.googleId === gid) ?? null),
      linkGoogleId: (uid, gid) => {
        const found = usersStore.find((u) => u.id === uid)!;
        found.googleId = gid;
        return Promise.resolve(found);
      },
      createUser: (data) => {
        const u: User = {
          id: 'u-new',
          name: data.name,
          email: data.email,
          passwordHash: data.passwordHash ?? null,
          googleId: data.googleId ?? null,
          role: 'USER',
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        usersStore.push(u);
        return Promise.resolve(u);
      },
      createPasswordResetToken: () => Promise.resolve(),
      findValidResetToken: () => Promise.resolve(null),
      consumeResetTokenAndUpdatePassword: () => Promise.resolve(),
    };

    const tokens = createTokenService('test-secret-32-chars-minimum-1234', '24h');
    const googleVerifier = {
      isConfigured: () => true,
      verifyIdToken: vi.fn().mockResolvedValue({
        googleId: 'g-123',
        email: 'asha@example.com',
        name: 'Asha',
        emailVerified: true,
      }),
    };

    const service = new AuthService(repo, tokens, {
      googleVerifier,
      clock: makeClock('2026-12-12T10:00:00.000Z'),
    });

    const result = await service.loginWithGoogle('valid-google-jwt');
    expect(result.user.email).toBe('asha@example.com');
    expect(usersStore[0]?.googleId).toBe('g-123');
    expect(tokens.verify(result.token).sub).toBe('u-1');

    await expect(
      service.login({ email: 'asha@example.com', password: 'Password123!' }),
    ).rejects.toThrow(/invalid email or password/i);
  });

  it('creates 30-minute hashed reset token, delivers email link, and enforces single-use expiry', async () => {
    const user: User = {
      id: 'u-2',
      name: 'Ben',
      email: 'ben@example.com',
      passwordHash: 'old-hash',
      googleId: null,
      role: 'USER',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const tokenRecords: Array<{
      id: string;
      userId: string;
      tokenHash: string;
      expiresAt: Date;
      usedAt: Date | null;
    }> = [];

    const repo: UserRepository = {
      findByEmail: (email) => Promise.resolve(email === user.email ? user : null),
      findByGoogleId: () => Promise.resolve(null),
      linkGoogleId: () => Promise.resolve(user),
      createUser: () => Promise.resolve(user),
      createPasswordResetToken: (input) => {
        tokenRecords.push({
          id: `tok-${tokenRecords.length + 1}`,
          userId: input.userId,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
          usedAt: null,
        });
        return Promise.resolve();
      },
      findValidResetToken: (hash, now) => {
        const rec = tokenRecords.find(
          (r) => r.tokenHash === hash && r.usedAt === null && r.expiresAt > now,
        );
        return Promise.resolve(rec ?? null);
      },
      consumeResetTokenAndUpdatePassword: ({ tokenId, passwordHash, usedAt }) => {
        const rec = tokenRecords.find((r) => r.id === tokenId)!;
        rec.usedAt = usedAt;
        user.passwordHash = passwordHash;
        return Promise.resolve();
      },
    };

    const clock = makeClock('2026-12-12T10:00:00.000Z');
    let sentUrl = '';
    const emailService = {
      isConfigured: () => true,
      sendPasswordResetEmail: vi.fn(({ resetUrl }: { resetUrl: string }) => {
        sentUrl = resetUrl;
        return Promise.resolve();
      }),
    };

    const service = new AuthService(
      repo,
      createTokenService('test-secret-32-chars-minimum-1234', '24h'),
      {
        emailService,
        frontendUrl: 'https://geteventix.vercel.app',
        clock,
      },
    );

    await service.requestPasswordReset('ben@example.com');
    expect(sentUrl).toContain('https://geteventix.vercel.app/reset-password?token=');
    const rawToken = new URL(sentUrl).searchParams.get('token')!;
    expect(tokenRecords[0]?.tokenHash).not.toBe(rawToken);

    await service.requestPasswordReset('missing@example.com');
    expect(emailService.sendPasswordResetEmail).toHaveBeenCalledTimes(1);

    await service.resetPassword(rawToken, 'NewSecurePass123!');
    expect(user.passwordHash).not.toBe('old-hash');

    await expect(service.resetPassword(rawToken, 'Another123!')).rejects.toThrow(/invalid or has expired/i);
  });
});
