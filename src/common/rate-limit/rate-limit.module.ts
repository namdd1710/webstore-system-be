import { Module } from '@nestjs/common';
import { InMemoryRateLimiter } from './in-memory-rate-limiter';
import { RateLimitGuard } from './rate-limit.guard';

@Module({
  providers: [InMemoryRateLimiter, RateLimitGuard],
  exports: [RateLimitGuard, InMemoryRateLimiter],
})
export class RateLimitModule {}
