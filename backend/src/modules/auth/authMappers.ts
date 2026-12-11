import type { User } from '../../generated/prisma/client.js';
import type { UserRole } from '../../services/tokenService.js';

export interface UserDTO {
  id: string;
  name: string;
  email: string;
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
    role: user.role === 'ADMIN' ? 'admin' : 'user',
  };
}
