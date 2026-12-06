import type { ApiErrorPayload } from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;
  public readonly details?: Record<string, unknown>;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.status = payload.status;
    this.code = payload.code;
    this.details = payload.details;
  }
}

let csrfTokenStore: string | null = null;

export function setCsrfToken(token: string | null): void {
  csrfTokenStore = token;
}

export function getCsrfToken(): string | null {
  return csrfTokenStore;
}

const DEFAULT_STATUS_MESSAGES: Record<number, string> = {
  400: 'The request was invalid. Please check your input and try again.',
  401: 'Your session has expired or you are not authenticated.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource could not be found.',
  409: 'This resource already exists or conflicts with current state.',
  500: 'An unexpected server error occurred. Please try again later.',
};

async function parseErrorResponse(response: Response): Promise<ApiError> {
  const status = response.status;
  let message = DEFAULT_STATUS_MESSAGES[status] || `Request failed with status ${status}`;
  let code: string | undefined;
  let details: Record<string, unknown> | undefined;

  try {
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const body = (await response.json()) as Record<string, unknown>;
      if (typeof body.message === 'string' && body.message.trim()) {
        message = body.message;
      } else if (typeof body.error === 'string' && body.error.trim()) {
        message = body.error;
      }
      if (typeof body.code === 'string') {
        code = body.code;
      }
      if (body.details && typeof body.details === 'object') {
        details = body.details as Record<string, unknown>;
      }
    }
  } catch {
    // Fallback to default status message when body is empty or non-JSON
  }

  return new ApiError({ status, message, code, details });
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipUnauthorizedEvent?: boolean;
}

export async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers: customHeaders, skipUnauthorizedEvent, ...rest } = options;
  const headers = new Headers(customHeaders);

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (!isFormData && body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (csrfTokenStore && rest.method && !['GET', 'HEAD', 'OPTIONS'].includes(rest.method.toUpperCase())) {
    headers.set('X-CSRF-Token', csrfTokenStore);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...rest,
    headers,
    credentials: 'include',
    body: isFormData ? (body as FormData) : body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const error = await parseErrorResponse(response);
    if (response.status === 401 && !skipUnauthorizedEvent) {
      window.dispatchEvent(new CustomEvent('trustvault:unauthorized'));
    }
    throw error;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return (await response.json()) as T;
  }

  return (await response.text()) as unknown as T;
}

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}
