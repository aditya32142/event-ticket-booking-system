import { describe, expect, it, vi } from 'vitest';
import type { Env } from '../../src/config/env.js';
import type { User } from '../../src/generated/prisma/client.js';
import { AuthService } from '../../src/modules/auth/authService.js';
import type { UserRepository } from '../../src/modules/auth/userRepository.js';
import { createEmailService } from '../../src/services/emailService.js';
import { createGoogleTokenVerifier } from '../../src/services/googleAuthService.js';
import { createTokenService } from '../../src/services/tokenService.js';

const { mockSendMail, mockVerifyIdToken } = vi.hoisted(() => ({
  mockSendMail: vi.fn().mockResolvedValue({ messageId: 'msg-1' }),
  mockVerifyIdToken: vi.fn(),
}));

vi.mock('nodemailer', () => ({
  default: {
    createTransport: vi.fn(() => ({
      sendMail: mockSendMail,
    })),
  },
}));

vi.mock('google-auth-library', () => ({
  OAuth2Client: class MockOAuth2Client {
    verifyIdToken = mockVerifyIdToken;
  },
}));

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
  it('registers new Google users, blocks duplicate signup, allows Google login, and never auto-merges email accounts', async () => {
    const usersStore: User[] = [
      {
        id: 'u-email-only',
        name: 'Email User',
        email: 'emailonly@example.com',
        username: null,
        avatarUrl: null,
        passwordHash: 'bcrypt-hash-here',
        googleId: null,
        role: 'USER',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    const repo: UserRepository = {
      findById: (id) => Promise.resolve(usersStore.find((u) => u.id === id) ?? null),
      findByEmail: (email) => Promise.resolve(usersStore.find((u) => u.email === email) ?? null),
      findByGoogleId: (gid) => Promise.resolve(usersStore.find((u) => u.googleId === gid) ?? null),
      linkGoogleId: (uid, gid) => {
        const found = usersStore.find((u) => u.id === uid)!;
        found.googleId = gid;
        return Promise.resolve(found);
      },
      updateProfile: (uid, data) => {
        const found = usersStore.find((u) => u.id === uid)!;
        if (data.username !== undefined) found.username = data.username;
        if (data.avatarUrl !== undefined) found.avatarUrl = data.avatarUrl;
        return Promise.resolve(found);
      },
      createUser: (data) => {
        const u: User = {
          id: `u-${usersStore.length + 1}`,
          name: data.name,
          email: data.email,
          username: null,
          avatarUrl: null,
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
    const verifyIdToken = vi.fn();
    const googleVerifier = {
      isConfigured: () => true,
      verifyIdToken,
    };

    const service = new AuthService(repo, tokens, {
      googleVerifier,
      clock: makeClock('2026-12-12T10:00:00.000Z'),
    });

    // 1. New Google user signs up via signup intent -> succeeds
    verifyIdToken.mockResolvedValueOnce({
      googleId: 'g-new-1',
      email: 'newgoogle@example.com',
      name: 'New Google User',
      emailVerified: true,
    });
    const signedUp = await service.loginWithGoogle('tok-1', 'signup');
    expect(signedUp.user.email).toBe('newgoogle@example.com');
    expect(tokens.verify(signedUp.token).sub).toBe(signedUp.user.id);

    // 2. Existing Google user clicks Continue with Google on Register (signup) -> 409 ACCOUNT_ALREADY_EXISTS
    verifyIdToken.mockResolvedValueOnce({
      googleId: 'g-new-1',
      email: 'newgoogle@example.com',
      name: 'New Google User',
      emailVerified: true,
    });
    await expect(service.loginWithGoogle('tok-2', 'signup')).rejects.toMatchObject({
      statusCode: 409,
      code: 'ACCOUNT_ALREADY_EXISTS',
      message: 'An account with this Google account already exists. Please log in instead.',
    });

    // 3. Existing Google user clicks Continue with Google on Login (login) -> succeeds normally
    verifyIdToken.mockResolvedValueOnce({
      googleId: 'g-new-1',
      email: 'newgoogle@example.com',
      name: 'New Google User',
      emailVerified: true,
    });
    const loggedIn = await service.loginWithGoogle('tok-3', 'login');
    expect(loggedIn.user.id).toBe(signedUp.user.id);

    // 4. Existing email/password user is NEVER auto-merged on login or signup
    verifyIdToken.mockResolvedValue({
      googleId: 'g-spoof',
      email: 'emailonly@example.com',
      name: 'Email User',
      emailVerified: true,
    });
    await expect(service.loginWithGoogle('tok-4', 'login')).rejects.toMatchObject({
      statusCode: 409,
      code: 'EMAIL_ACCOUNT_EXISTS',
    });
    await expect(service.loginWithGoogle('tok-5', 'signup')).rejects.toMatchObject({
      statusCode: 409,
      code: 'ACCOUNT_ALREADY_EXISTS',
    });
    expect(usersStore[0]?.googleId).toBeNull();

    // Google-only user still cannot sign in with password
    await expect(
      service.login({ email: 'newgoogle@example.com', password: 'Password123!' }),
    ).rejects.toThrow(/invalid email or password/i);
  });

  it('creates 30-minute hashed reset token, delivers email link, and enforces single-use expiry', async () => {
    const user: User = {
      id: 'u-2',
      name: 'Ben',
      email: 'ben@example.com',
      username: null,
      avatarUrl: null,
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

  it('exercises EmailService configured SMTP delivery, test no-op, and production 503 failure', async () => {
    const baseEnv: Env = {
      DATABASE_URL: 'postgres://local/db',
      JWT_SECRET: 'test-secret-32-chars-minimum-1234',
      JWT_EXPIRES_IN: '24h',
      CORS_ORIGIN: 'http://localhost:5173',
      NODE_ENV: 'test',
      PORT: 3000,
      LOG_LEVEL: 'silent',
      FRONTEND_URL: 'http://localhost:5173',
      SMTP_PORT: 587,
      SMTP_SECURE: false,
    };

    const devEmail = createEmailService(baseEnv);
    expect(devEmail.isConfigured()).toBe(false);
    await expect(
      devEmail.sendPasswordResetEmail({
        to: 'asha@example.com',
        name: 'Asha',
        resetUrl: 'https://geteventix.vercel.app/reset-password?token=abc',
      }),
    ).resolves.toBeUndefined();

    const prodEmail = createEmailService({ ...baseEnv, NODE_ENV: 'production' });
    await expect(
      prodEmail.sendPasswordResetEmail({
        to: 'asha@example.com',
        name: 'Asha',
        resetUrl: 'https://geteventix.vercel.app/reset-password?token=abc',
      }),
    ).rejects.toMatchObject({ statusCode: 503, code: 'EMAIL_SERVICE_UNAVAILABLE' });

    mockSendMail.mockClear();
    const smtpEmail = createEmailService({
      ...baseEnv,
      SMTP_HOST: 'smtp.example.com',
      SMTP_USER: 'mailer@eventix.app',
      SMTP_PASS: 'app-password',
      EMAIL_FROM: 'no-reply@eventix.app',
    });
    expect(smtpEmail.isConfigured()).toBe(true);
    await smtpEmail.sendPasswordResetEmail({
      to: 'asha@example.com',
      name: 'Asha',
      resetUrl: 'https://geteventix.vercel.app/reset-password?token=xyz',
    });
    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'asha@example.com',
        subject: 'Reset your Eventix password',
      }),
    );
  });

  it('exercises GoogleTokenVerifier configured, invalid token, unverified email, and unconfigured paths', async () => {
    const unconfigured = createGoogleTokenVerifier(undefined);
    expect(unconfigured.isConfigured()).toBe(false);
    await expect(unconfigured.verifyIdToken('tok')).rejects.toMatchObject({
      statusCode: 503,
      code: 'GOOGLE_AUTH_NOT_CONFIGURED',
    });

    const verifier = createGoogleTokenVerifier('google-client-id-123');
    expect(verifier.isConfigured()).toBe(true);

    mockVerifyIdToken.mockRejectedValueOnce(new Error('bad sig'));
    await expect(verifier.verifyIdToken('bad-token')).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_GOOGLE_TOKEN',
    });

    mockVerifyIdToken.mockResolvedValueOnce({
      getPayload: () => ({ sub: 'g-1', email: 'unverified@example.com', email_verified: false }),
    });
    await expect(verifier.verifyIdToken('unverified')).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_GOOGLE_TOKEN',
    });

    mockVerifyIdToken.mockResolvedValueOnce({
      getPayload: () => ({
        sub: 'g-sub-9',
        email: '  Priya@Example.com ',
        name: 'Priya Nair',
        email_verified: true,
      }),
    });
    await expect(verifier.verifyIdToken('valid-token')).resolves.toEqual({
      googleId: 'g-sub-9',
      email: 'priya@example.com',
      name: 'Priya Nair',
      emailVerified: true,
    });
  });

  it('updates optional username and avatarUrl via getMe & updateProfile without changing name/email', async () => {
    const user: User = {
      id: 'u-prof',
      name: 'Aditya Wattamwar',
      email: 'aditya@example.com',
      username: null,
      avatarUrl: null,
      passwordHash: 'hash',
      googleId: null,
      role: 'USER',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const repo: UserRepository = {
      findById: (id) => Promise.resolve(id === user.id ? user : null),
      findByEmail: () => Promise.resolve(null),
      findByGoogleId: () => Promise.resolve(null),
      linkGoogleId: () => Promise.resolve(user),
      createUser: () => Promise.resolve(user),
      updateProfile: (_uid, data) => {
        if (data.username !== undefined) user.username = data.username;
        if (data.avatarUrl !== undefined) user.avatarUrl = data.avatarUrl;
        return Promise.resolve(user);
      },
      createPasswordResetToken: () => Promise.resolve(),
      findValidResetToken: () => Promise.resolve(null),
      consumeResetTokenAndUpdatePassword: () => Promise.resolve(),
    };

    const service = new AuthService(
      repo,
      createTokenService('test-secret-32-chars-minimum-1234', '24h'),
    );
    const updated = await service.updateProfile('u-prof', {
      username: '  aditya_live  ',
      avatarUrl: 'data:image/png;base64,AAAA',
    });
    expect(updated).toMatchObject({
      name: 'Aditya Wattamwar',
      email: 'aditya@example.com',
      username: 'aditya_live',
      avatarUrl: 'data:image/png;base64,AAAA',
    });

    const fetched = await service.getMe('u-prof');
    expect(fetched.username).toBe('aditya_live');
    await expect(service.getMe('missing')).rejects.toMatchObject({ statusCode: 404 });
  });
});
