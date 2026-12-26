import type { ErrorCode, ErrorResponse } from '@choviet/contracts';

export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly fields: Record<string, string>;

  constructor({ error }: ErrorResponse) {
    super(error.message);
    this.name = 'ApiError';
    this.code = error.code;
    this.fields = (error.details?.fields as Record<string, string> | undefined) ?? {};
  }
}

const offline: ErrorResponse = {
  error: { code: 'INTERNAL', message: 'Không kết nối được máy chủ, vui lòng thử lại' },
};

function csrfToken(): string | undefined {
  return document.cookie.match(/(?:^|; )cv_csrf=([^;]*)/)?.[1];
}

async function send(path: string, method: string, body?: unknown): Promise<Response> {
  const headers = new Headers();
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers.set('Content-Type', 'application/json');
  const csrf = csrfToken();
  if (csrf) headers.set('X-CSRF-Token', csrf);
  try {
    return await fetch(`/api${path}`, {
      method,
      headers,
      body: isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(offline);
  }
}

async function toError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => offline)) as ErrorResponse;
  return new ApiError(body.error ? body : offline);
}

// Refresh tokens work once, so tabs take turns: two tabs sending the same token looks like theft.
async function refresh(): Promise<boolean> {
  if (!csrfToken()) return false;
  return navigator.locks.request('cv-refresh', async () => {
    return (await send('/v1/auth/refresh', 'POST')).ok;
  });
}

export async function api<T = void>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let response = await send(path, method, body);
  if (response.status === 401) {
    const error = await toError(response);
    if (error.code !== 'UNAUTHENTICATED' || !(await refresh())) throw error;
    response = await send(path, method, body);
  }
  if (!response.ok) throw await toError(response);
  return (response.status === 204 ? undefined : await response.json()) as T;
}
