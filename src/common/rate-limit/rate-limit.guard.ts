import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { InMemoryRateLimiter } from './in-memory-rate-limiter';

export const RATE_LIMIT = 'rateLimit';

export interface RateLimitPolicy {
  scope: string;
  limit: number;
  windowMs: number;
}

export const LOGIN_RATE_LIMIT: RateLimitPolicy = { scope: 'login', limit: 5, windowMs: 60_000 };
export const ORDER_REQUEST_RATE_LIMIT: RateLimitPolicy = {
  scope: 'order-request',
  limit: 3,
  windowMs: 60 * 60_000,
};

export const RateLimit = (policy: RateLimitPolicy) => SetMetadata(RATE_LIMIT, policy);

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly limiter: InMemoryRateLimiter,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const policy = this.reflector.getAllAndOverride<RateLimitPolicy>(RATE_LIMIT, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!policy) return true;
    const request = context.switchToHttp().getRequest<Request>();
    const ip = request.ip ?? request.socket.remoteAddress ?? 'unknown';
    const result = this.limiter.take(`${policy.scope}:${ip}`, policy.limit, policy.windowMs);
    if (result.allowed) return true;

    context
      .switchToHttp()
      .getResponse<Response>()
      .setHeader('Retry-After', Math.ceil(result.retryAfterMs / 1000));
    throw new HttpException(
      'Too many requests; please try again later',
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
