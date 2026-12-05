import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request } from 'express';
import { REFRESH_COOKIE_NAME, REFRESH_COOKIE_PATH } from '../../infrastructure/auth.config';

export function refreshCookie(request: Request): string | undefined {
  const value = request.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${REFRESH_COOKIE_NAME}=`))
    ?.slice(REFRESH_COOKIE_NAME.length + 1);
  if (!value) return undefined;
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

export function refreshCookieOptions(config: ConfigService): CookieOptions {
  const secure =
    config.get<string>('NODE_ENV') === 'production' ||
    config.get<string>('AUTH_COOKIE_SECURE') === 'true';
  const sameSite = config.get<string>('AUTH_COOKIE_SAME_SITE', 'lax');
  if (!['lax', 'strict', 'none'].includes(sameSite))
    throw new Error('AUTH_COOKIE_SAME_SITE must be lax, strict, or none');
  if (sameSite === 'none' && !secure)
    throw new Error('SameSite=None requires AUTH_COOKIE_SECURE=true');
  return {
    httpOnly: true,
    secure,
    sameSite: sameSite as 'lax' | 'strict' | 'none',
    path: REFRESH_COOKIE_PATH,
  };
}
