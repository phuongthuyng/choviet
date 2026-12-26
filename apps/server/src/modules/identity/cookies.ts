import type { CookieOptions, Response } from 'express';
import type { IssuedTokens } from './auth.service.js';
import { REFRESH_TTL_SECONDS } from './tokens.js';

export const cookieNames = { access: 'cv_access', refresh: 'cv_refresh', csrf: 'cv_csrf' } as const;

const base = (secure: boolean): CookieOptions => ({
  httpOnly: true,
  secure,
  sameSite: 'lax',
  path: '/',
});

export function setAuthCookies(res: Response, tokens: IssuedTokens, secure: boolean): void {
  const options = { ...base(secure), maxAge: REFRESH_TTL_SECONDS * 1000 };
  res.cookie(cookieNames.access, tokens.access, options);
  res.cookie(cookieNames.refresh, tokens.refresh, options);
  // Readable by our pages, which copy it into the X-CSRF-Token header.
  res.cookie(cookieNames.csrf, tokens.csrf, { ...options, httpOnly: false });
}

export function clearAuthCookies(res: Response, secure: boolean): void {
  for (const name of Object.values(cookieNames)) res.clearCookie(name, base(secure));
}
