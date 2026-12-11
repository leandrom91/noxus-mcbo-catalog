export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  check(key: string): RateLimitResult;
  reset(key: string): void;
}

interface Bucket {
  count: number;
  resetAt: number;
}

export class InMemoryRateLimiter implements RateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number, windowSeconds: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowSeconds * 1000;
  }

  check(key: string): RateLimitResult {
    const now = Date.now();
    this.pruneExpired(now);

    const existing = this.buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return {
        allowed: true,
        remaining: Math.max(0, this.maxRequests - 1),
        retryAfterSeconds: Math.ceil(this.windowMs / 1000),
      };
    }

    if (existing.count >= this.maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - existing.count),
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }

  private pruneExpired(now: number): void {
    if (this.buckets.size < 500) return;
    for (const [k, bucket] of this.buckets.entries()) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(k);
      }
    }
  }
}

declare global {
  var __noxusLoginRateLimiter: InMemoryRateLimiter | undefined;
  var __noxusAdminApiRateLimiter: InMemoryRateLimiter | undefined;
}

export function getLoginRateLimiter(): RateLimiter {
  if (!globalThis.__noxusLoginRateLimiter) {
    // 5 login attempts per 15 minutes
    globalThis.__noxusLoginRateLimiter = new InMemoryRateLimiter(5, 15 * 60);
  }
  return globalThis.__noxusLoginRateLimiter;
}

export function getAdminApiRateLimiter(): RateLimiter {
  if (!globalThis.__noxusAdminApiRateLimiter) {
    // 60 admin API requests per minute
    globalThis.__noxusAdminApiRateLimiter = new InMemoryRateLimiter(60, 60);
  }
  return globalThis.__noxusAdminApiRateLimiter;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "127.0.0.1";
}
