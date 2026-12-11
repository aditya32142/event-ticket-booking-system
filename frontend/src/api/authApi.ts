import { apiRequest } from './client';
import type { UserDTO } from './types';

export function registerUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: UserDTO }> {
  return apiRequest<{ user: UserDTO }>('/auth/register', {
    method: 'POST',
    body: input,
    skipAuthRedirect: true,
  });
}

export function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ token: string; user: UserDTO }> {
  return apiRequest<{ token: string; user: UserDTO }>('/auth/login', {
    method: 'POST',
    body: input,
    skipAuthRedirect: true,
  });
}
