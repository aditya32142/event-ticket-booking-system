import bcrypt from 'bcryptjs';
import { UnauthenticatedError } from '../../domain/errors.js';
import type { TokenService } from '../../services/tokenService.js';
import { toUserDto, type UserDTO } from './authMappers.js';
import type { LoginInput, RegisterInput } from './authSchemas.js';
import type { UserRepository } from './userRepository.js';

const BCRYPT_ROUNDS = 10;

export interface AuthServiceResult {
  token: string;
  user: UserDTO;
}

/**
 * Handles user registration and credential authentication without touching HTTP or Prisma directly.
 */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
  ) {}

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
    // Use an identical error for missing user and wrong password to prevent account enumeration.
    if (!user) {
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
}
