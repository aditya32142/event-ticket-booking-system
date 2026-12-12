import type { UserDTO } from '../api/types';

/**
 * Returns the user's chosen public username when set, otherwise falls back to their full name.
 * Note: Event tickets always display the legal/account full name (`user.name`), not `username`.
 */
export function getDisplayName(user?: Pick<UserDTO, 'name' | 'username'> | null): string {
  const custom = user?.username?.trim();
  if (custom) return custom;
  return user?.name ?? 'User';
}
