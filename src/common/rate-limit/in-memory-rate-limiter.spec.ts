import { describe, expect, it } from 'vitest';
import { InMemoryRateLimiter } from './in-memory-rate-limiter';

describe('InMemoryRateLimiter', () => {
  it('allows the configured number of hits per key and blocks the next hit', () => {
    const limiter = new InMemoryRateLimiter();
    expect(limiter.take('ip-a', 3, 1000, 100).allowed).toBe(true);
    expect(limiter.take('ip-a', 3, 1000, 200).allowed).toBe(true);
    expect(limiter.take('ip-a', 3, 1000, 300).allowed).toBe(true);
    expect(limiter.take('ip-a', 3, 1000, 400)).toEqual({ allowed: false, retryAfterMs: 700 });
    expect(limiter.take('ip-b', 3, 1000, 400).allowed).toBe(true);
  });

  it('starts a new window when the old one expires', () => {
    const limiter = new InMemoryRateLimiter();
    limiter.take('ip-a', 1, 1000, 100);
    expect(limiter.take('ip-a', 1, 1000, 1100).allowed).toBe(true);
  });
});
