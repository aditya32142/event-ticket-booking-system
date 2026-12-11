import { getPrismaErrorCode } from '../../db/prismaErrors.js';
import { ConflictError } from '../../domain/errors.js';
import type { PrismaClient, User } from '../../generated/prisma/client.js';

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
}

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  createUser(data: CreateUserData): Promise<User>;
}

/**
 * Prisma-backed UserRepository. Maps unique email violations to ConflictError('EMAIL_TAKEN')
 * so concurrent duplicate registrations resolve deterministically to 409.
 */
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async createUser(data: CreateUserData): Promise<User> {
    try {
      return await this.prisma.user.create({
        data: {
          name: data.name,
          email: data.email,
          passwordHash: data.passwordHash,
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
}
