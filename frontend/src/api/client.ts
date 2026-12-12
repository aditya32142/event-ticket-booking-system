import type { ApiErrorDetail, ApiErrorEnvelope } from './types';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: ApiErrorDetail[],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3000/api';

function readStoredAuthToken(): string | null {
  try {
    const raw = window.localStorage.getItem('eventix_session');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: unknown };
    return typeof parsed.token === 'string' && parsed.token.length > 0 ? parsed.token : null;
  } catch {
    return null;
  }
}

let authTokenGetter: () => string | null = readStoredAuthToken;
let unauthorizedHandler: () => void = () => {};
let slowRequestHandler: (isSlow: boolean) => void = () => {};

export function getAuthToken(): string | null {
  return authTokenGetter();
}

export function configureApiClient(handlers: {
  getToken: () => string | null;
  onUnauthorized: () => void;
  onSlowRequest?: (isSlow: boolean) => void;
}): void {
  authTokenGetter = handlers.getToken;
  unauthorizedHandler = handlers.onUnauthorized;
  slowRequestHandler = handlers.onSlowRequest ?? (() => {});
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    skipAuthRedirect?: boolean;
  } = {},
): Promise<T> {
  const { method = 'GET', body, skipAuthRedirect = false } = options;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 60_000);
  const slowTimerId = window.setTimeout(() => slowRequestHandler(true), 4_000);

  const headers: Record<string, string> = {};
  const token = authTokenGetter();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (response.status === 204) {
      return undefined as T;
    }

    const json = (await response.json().catch(() => null)) as
      | { data: T }
      | ApiErrorEnvelope
      | null;

    if (!response.ok) {
      if (response.status === 401 && !skipAuthRedirect) {
        unauthorizedHandler();
      }
      const errObj = json && 'error' in json ? json.error : null;
      throw new ApiError(
        response.status,
        errObj?.code ?? 'REQUEST_FAILED',
        errObj?.message ?? `Request failed with status ${response.status}`,
        errObj?.details,
      );
    }

    if (!json || !('data' in json)) {
      throw new ApiError(response.status, 'INVALID_RESPONSE', 'Unexpected server response');
    }

    return json.data;
  } finally {
    window.clearTimeout(timeoutId);
    window.clearTimeout(slowTimerId);
    slowRequestHandler(false);
  }
}
