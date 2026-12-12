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
let activeSlowRequests = 0;

function updateSlowState(delta: 1 | -1) {
  activeSlowRequests = Math.max(0, activeSlowRequests + delta);
  slowRequestHandler(activeSlowRequests > 0);
}

const MAX_GET_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 400;
const RETRYABLE_GATEWAY_STATUSES = new Set([502, 503, 504]);
const OFFLINE_MESSAGE = 'Unable to connect. Please check your internet connection or try again.';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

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
  const canRetry = method === 'GET';
  const maxAttempts = canRetry ? MAX_GET_RETRIES + 1 : 1;

  const headers: Record<string, string> = {};
  const token = authTokenGetter();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let slowMarked = false;
  const slowTimerId = window.setTimeout(() => {
    slowMarked = true;
    updateSlowState(1);
  }, 3_500);

  try {
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 45_000);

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
          if (RETRYABLE_GATEWAY_STATUSES.has(response.status) && attempt < maxAttempts - 1) {
            await delay(RETRY_BASE_DELAY_MS * 2 ** attempt);
            continue;
          }
          if (response.status === 401 && !skipAuthRedirect) {
            unauthorizedHandler();
          }
          if (RETRYABLE_GATEWAY_STATUSES.has(response.status)) {
            throw new ApiError(response.status, 'SERVER_UNAVAILABLE', OFFLINE_MESSAGE);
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
      } catch (err) {
        if (err instanceof ApiError) {
          throw err;
        }
        if (attempt < maxAttempts - 1) {
          await delay(RETRY_BASE_DELAY_MS * 2 ** attempt);
          continue;
        }
        throw new ApiError(0, 'NETWORK_UNAVAILABLE', OFFLINE_MESSAGE);
      } finally {
        window.clearTimeout(timeoutId);
      }
    }

    throw new ApiError(0, 'NETWORK_UNAVAILABLE', OFFLINE_MESSAGE);
  } finally {
    window.clearTimeout(slowTimerId);
    if (slowMarked) {
      updateSlowState(-1);
    }
  }
}
