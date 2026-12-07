export interface RateLimitResult {
  allowed: boolean;
  retryAfterMs: number;
}

interface RateLimitBucket {
  hits: number;
  resetAt: number;
}

export class InMemoryRateLimiter {
  private readonly buckets = new Map<string, RateLimitBucket>();
  private calls = 0;

  take(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
    const current = this.buckets.get(key);
    if (!current || current.resetAt <= now) {
      this.buckets.set(key, { hits: 1, resetAt: now + windowMs });
      this.pruneOccasionally(now);
      return { allowed: true, retryAfterMs: 0 };
    }

    if (current.hits >= limit) {
      return { allowed: false, retryAfterMs: current.resetAt - now };
    }

    current.hits += 1;
    return { allowed: true, retryAfterMs: 0 };
  }

  private pruneOccasionally(now: number): void {
    this.calls += 1;
    if (this.calls % 128 !== 0) return;
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) this.buckets.delete(key);
    }
  }
}
