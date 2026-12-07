import 'reflect-metadata';
import { HttpException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthController } from '../../modules/auth/presentation/http/auth.controller';
import { OrderRequestsController } from '../../modules/order-requests/presentation/http/order-requests.controller';
import { InMemoryRateLimiter } from './in-memory-rate-limiter';
import { RateLimitGuard } from './rate-limit.guard';

function context(handler: Function, ip: string, setHeader = vi.fn()): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => Object,
    switchToHttp: () => ({
      getRequest: () => ({ ip, headers: { 'x-forwarded-for': 'untrusted' } }),
      getResponse: () => ({ setHeader }),
    }),
  } as unknown as ExecutionContext;
}

afterEach(() => vi.useRealTimers());

describe('rate limit route policies', () => {
  it('limits login to five attempts per minute per IP, using its route policy', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-07T10:00:00Z'));
    const guard = new RateLimitGuard(new Reflector(), new InMemoryRateLimiter());
    const setHeader = vi.fn();
    const ctx = context(AuthController.prototype.login, 'ip-a', setHeader);
    for (let i = 0; i < 5; i += 1) expect(guard.canActivate(ctx)).toBe(true);
    try {
      guard.canActivate(ctx);
      expect.fail('Expected HTTP 429');
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(429);
    }
    expect(setHeader).toHaveBeenCalledWith('Retry-After', 60);
    expect(guard.canActivate(context(AuthController.prototype.login, 'ip-b'))).toBe(true);
    vi.advanceTimersByTime(60_000);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('limits orders to three per hour and keeps login and order buckets independent', () => {
    vi.useFakeTimers();
    const guard = new RateLimitGuard(new Reflector(), new InMemoryRateLimiter());
    const ctx = context(OrderRequestsController.prototype.create, 'ip-a');
    for (let i = 0; i < 3; i += 1) expect(guard.canActivate(ctx)).toBe(true);
    expect(() => guard.canActivate(ctx)).toThrow(HttpException);
    expect(guard.canActivate(context(AuthController.prototype.login, 'ip-a'))).toBe(true);
    vi.advanceTimersByTime(60 * 60_000);
    expect(guard.canActivate(ctx)).toBe(true);
  });
});
