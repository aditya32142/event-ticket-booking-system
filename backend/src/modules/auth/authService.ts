import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Clock } from '../../domain/clock.js';
import { systemClock } from '../../domain/clock.js';
import { ConflictError, NotFoundError, UnauthenticatedError, ValidationError } from '../../domain/errors.js';
import type { EmailService } from '../../services/emailService.js';
import type { GoogleTokenVerifier } from '../../services/googleAuthService.js';
import type { TokenService } from '../../services/tokenService.js';
import { toUserDto, type UserDTO } from './authMappers.js';
import type { LoginInput, RegisterInput, UpdateProfileInput } from './authSchemas.js';
import type { UserRepository } from './userRepository.js';

const BCRYPT_ROUNDS = 10;
const RESET_TTL_MS = 30 * 60 * 1000;

export interface AuthServiceResult {
  token: string;
  user: UserDTO;
}

export interface AuthProviderConfig {
  googleClientId: string | null;
  emailResetEnabled: boolean;
}

function hashResetToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

/**
 * Handles registration, local login, Google OAuth, and password recovery.
 */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
    private readonly options: {
      clock?: Clock;
      googleVerifier?: GoogleTokenVerifier;
      emailService?: EmailService;
      googleClientId?: string;
      frontendUrl?: string;
    } = {},
  ) {}

  getProviderConfig(): AuthProviderConfig {
    return {
      googleClientId: this.options.googleClientId ?? null,
      emailResetEnabled: this.options.emailService?.isConfigured() ?? false,
    };
  }

  async register(input: RegisterInput): Promise<UserDTO> {
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const created = await this.users.createUser({
      name: input.name,
      email: input.email,
      passwordHash,
    });
    return toUserDto(created);
  }

  async login(input: LoginInput): Promise<AuthServiceResult> {
    const user = await this.users.findByEmail(input.email);
    // Identical error for unknown user, Google-only user, or wrong password (prevents enumeration).
    if (!user || !user.passwordHash) {
      throw new UnauthenticatedError('INVALID_CREDENTIALS', 'Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthenticatedError('INVALID_CREDENTIALS', 'Invalid email or password');
    }

    const userDto = toUserDto(user);
    const token = this.tokens.sign({ sub: userDto.id, role: userDto.role });
    return { token, user: userDto };
  }

  async loginWithGoogle(
    credential: string,
    intent: 'login' | 'signup' = 'login',
  ): Promise<AuthServiceResult> {
    if (!this.options.googleVerifier) {
      throw new UnauthenticatedError(
        'GOOGLE_AUTH_NOT_CONFIGURED',
        'Google sign-in is not configured on the server',
      );
    }

    const identity = await this.options.googleVerifier.verifyIdToken(credential);
    const existingByGoogleId = await this.users.findByGoogleId(identity.googleId);
    const existingByEmail = existingByGoogleId
      ? null
      : await this.users.findByEmail(identity.email);

    if (intent === 'signup') {
      if (existingByGoogleId || existingByEmail) {
        throw new ConflictError(
          'ACCOUNT_ALREADY_EXISTS',
          'An account with this Google account already exists. Please log in instead.',
        );
      }
    }

    let user = existingByGoogleId;
    if (!user) {
      // Never auto-merge an existing email/password account onto a Google login by email alone.
      if (existingByEmail) {
        throw new ConflictError(
          'EMAIL_ACCOUNT_EXISTS',
          'An account with this email already exists. Please sign in with your email and password.',
        );
      }
      user = await this.users.createUser({
        name: identity.name,
        email: identity.email,
        passwordHash: null,
        googleId: identity.googleId,
      });
    }

    const userDto = toUserDto(user);
    const token = this.tokens.sign({ sub: userDto.id, role: userDto.role });
    return { token, user: userDto };
  }

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    const genericMessage = {
      message: 'If an account matches that email, password reset instructions have been sent.',
    };
    const user = await this.users.findByEmail(email);
    if (!user) {
      return genericMessage;
    }

    const now = (this.options.clock ?? systemClock).now();
    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = new Date(now.getTime() + RESET_TTL_MS);

    await this.users.createPasswordResetToken({
      userId: user.id,
      tokenHash,
      expiresAt,
    });

    const baseUrl = (this.options.frontendUrl ?? 'http://localhost:5173').replace(/\/+$/, '');
    const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

    if (this.options.emailService) {
      await this.options.emailService.sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl,
      });
    }

    return genericMessage;
  }

  async resetPassword(rawToken: string, newPassword: string): Promise<{ message: string }> {
    const now = (this.options.clock ?? systemClock).now();
    const tokenHash = hashResetToken(rawToken);
    const record = await this.users.findValidResetToken(tokenHash, now);
    if (!record) {
      throw new ValidationError('Password reset link is invalid or has expired', [
        { field: 'token', message: 'Password reset link is invalid or has expired' },
      ]);
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await this.users.consumeResetTokenAndUpdatePassword({
      tokenId: record.id,
      userId: record.userId,
      passwordHash,
      usedAt: now,
    });

    return { message: 'Your password has been updated. You can now sign in.' };
  }

  async getMe(userId: string): Promise<UserDTO> {
    if (!this.users.findById) {
      throw new NotFoundError('USER_NOT_FOUND', 'Account not found');
    }
    const user = await this.users.findById(userId);
    if (!user) {
      throw new NotFoundError('USER_NOT_FOUND', 'Account not found');
    }
    return toUserDto(user);
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserDTO> {
    if (!this.users.updateProfile) {
      throw new NotFoundError('USER_NOT_FOUND', 'Profile updates are unavailable');
    }
    const normalized: { username?: string | null; avatarUrl?: string | null } = {};
    if (input.username !== undefined) {
      normalized.username = input.username && input.username.trim() ? input.username.trim() : null;
    }
    if (input.avatarUrl !== undefined) {
      normalized.avatarUrl =
        input.avatarUrl && input.avatarUrl.trim() ? input.avatarUrl.trim() : null;
    }
    const updated = await this.users.updateProfile(userId, normalized);
    return toUserDto(updated);
  }

  async loginAsDemo(role: 'user' | 'admin'): Promise<AuthServiceResult> {
    if (!this.users.findOrCreateDemoUser) {
      throw new NotFoundError('USER_NOT_FOUND', 'Demo sign-in is unavailable');
    }
    const user = await this.users.findOrCreateDemoUser(role);
    const userDto = toUserDto(user);
    const token = this.tokens.sign({ sub: userDto.id, role: userDto.role });
    return { token, user: userDto };
  }
}
