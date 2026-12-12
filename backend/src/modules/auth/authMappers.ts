import type { User } from '../../generated/prisma/client.js';
import type { UserRole } from '../../services/tokenService.js';

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  username: string | null;
  avatarUrl: string | null;
  role: UserRole;
}

/**
 * Maps a persisted User record into a public UserDTO without exposing password hashes.
 */
export function toUserDto(user: User): UserDTO {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    username: user.username ?? null,
    avatarUrl: user.avatarUrl ?? null,
    role: user.role === 'ADMIN' ? 'admin' : 'user',
  };
}
