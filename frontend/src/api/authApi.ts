import { apiRequest } from './client';
import type { AuthProviderConfigDTO, UserDTO } from './types';

export function getAuthProviderConfig(): Promise<AuthProviderConfigDTO> {
  return apiRequest<AuthProviderConfigDTO>('/auth/config', { skipAuthRedirect: true });
}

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

export function loginWithGoogle(
  credential: string,
  intent: 'login' | 'signup' = 'login',
): Promise<{ token: string; user: UserDTO }> {
  return apiRequest<{ token: string; user: UserDTO }>('/auth/google', {
    method: 'POST',
    body: { credential, intent },
    skipAuthRedirect: true,
  });
}

export function loginAsDemo(role: 'user' | 'admin'): Promise<{ token: string; user: UserDTO }> {
  return apiRequest<{ token: string; user: UserDTO }>('/auth/demo', {
    method: 'POST',
    body: { role },
    skipAuthRedirect: true,
  });
}

export function requestPasswordReset(email: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>('/auth/forgot-password', {
    method: 'POST',
    body: { email },
    skipAuthRedirect: true,
  });
}

export function resetPasswordWithToken(
  token: string,
  password: string,
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>('/auth/reset-password', {
    method: 'POST',
    body: { token, password },
    skipAuthRedirect: true,
  });
}

export function updateMyProfile(input: {
  username?: string | null;
  avatarUrl?: string | null;
}): Promise<{ user: UserDTO }> {
  return apiRequest<{ user: UserDTO }>('/auth/profile', {
    method: 'PATCH',
    body: input,
  });
}
