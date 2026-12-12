import { getPrismaErrorCode } from '../../db/prismaErrors.js';
import { ConflictError } from '../../domain/errors.js';
import type { PrismaClient, User } from '../../generated/prisma/client.js';

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash?: string | null;
  googleId?: string | null;
}

export interface PasswordResetTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
}

export interface UserRepository {
  findById?(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByGoogleId(googleId: string): Promise<User | null>;
  createUser(data: CreateUserData): Promise<User>;
  linkGoogleId(userId: string, googleId: string): Promise<User>;
  updateProfile?(
    userId: string,
    data: { username?: string | null; avatarUrl?: string | null },
  ): Promise<User>;
  findOrCreateDemoUser?(role: 'user' | 'admin'): Promise<User>;
  createPasswordResetToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void>;
  findValidResetToken(tokenHash: string, now: Date): Promise<PasswordResetTokenRecord | null>;
  consumeResetTokenAndUpdatePassword(input: {
    tokenId: string;
    userId: string;
    passwordHash: string;
    usedAt: Date;
  }): Promise<void>;
}

/**
 * Prisma-backed UserRepository supporting local credentials, Google OAuth, and reset tokens.
 */
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { googleId } });
  }

  async createUser(data: CreateUserData): Promise<User> {
    try {
      return await this.prisma.user.create({
        data: {
          name: data.name,
          email: data.email,
          passwordHash: data.passwordHash ?? null,
          googleId: data.googleId ?? null,
          role: 'USER',
        },
      });
    } catch (err) {
      if (getPrismaErrorCode(err) === 'P2002') {
        throw new ConflictError('EMAIL_TAKEN', 'An account with this email already exists');
      }
      throw err;
    }
  }

  async linkGoogleId(userId: string, googleId: string): Promise<User> {
    return this.prisma.user.update({
      where: { id: userId },
      data: { googleId },
    });
  }

  async updateProfile(
    userId: string,
    data: { username?: string | null; avatarUrl?: string | null },
  ): Promise<User> {
    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: {
          ...(data.username !== undefined ? { username: data.username } : {}),
          ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl } : {}),
        },
      });
    } catch (err) {
      if (getPrismaErrorCode(err) === 'P2002') {
        throw new ConflictError('USERNAME_TAKEN', 'This username is already taken');
      }
      throw err;
    }
  }

  async findOrCreateDemoUser(role: 'user' | 'admin'): Promise<User> {
    const isAdmin = role === 'admin';
    const email = isAdmin ? 'demo.admin@eventix.app' : 'demo.customer@eventix.app';
    const name = isAdmin ? 'Demo Admin' : 'Demo Customer';
    return this.prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        name,
        email,
        role: isAdmin ? 'ADMIN' : 'USER',
        passwordHash: null,
      },
    });
  }

  async createPasswordResetToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.prisma.passwordResetToken.create({
      data: {
        userId: input.userId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
      },
    });
  }

  async findValidResetToken(
    tokenHash: string,
    now: Date,
  ): Promise<PasswordResetTokenRecord | null> {
    return this.prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: now },
      },
    });
  }

  async consumeResetTokenAndUpdatePassword(input: {
    tokenId: string;
    userId: string;
    passwordHash: string;
    usedAt: Date;
  }): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.passwordResetToken.update({
        where: { id: input.tokenId },
        data: { usedAt: input.usedAt },
      }),
      this.prisma.passwordResetToken.updateMany({
        where: {
          userId: input.userId,
          usedAt: null,
          id: { not: input.tokenId },
        },
        data: { usedAt: input.usedAt },
      }),
      this.prisma.user.update({
        where: { id: input.userId },
        data: { passwordHash: input.passwordHash },
      }),
    ]);
  }
}
