import { ConfigService } from '@nestjs/config';

export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;
export const REFRESH_COOKIE_NAME = 'refresh_token';
export const REFRESH_COOKIE_PATH = '/api/v1/auth';

export function authConfig(config: ConfigService) {
  const accessSecret = config.getOrThrow<string>('JWT_ACCESS_SECRET');
  const refreshSecret = config.getOrThrow<string>('JWT_REFRESH_SECRET');
  if (
    [accessSecret, refreshSecret].some(
      (secret) => secret.length < 32 || secret.startsWith('replace-with-'),
    )
  ) {
    throw new Error(
      'Set JWT_ACCESS_SECRET and JWT_REFRESH_SECRET to different random secrets of at least 32 characters',
    );
  }
  if (accessSecret === refreshSecret) throw new Error('JWT access and refresh secrets must differ');
  return { accessSecret, refreshSecret };
}
