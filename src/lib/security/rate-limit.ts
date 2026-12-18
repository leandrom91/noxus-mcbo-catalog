import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";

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

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_SECONDS = 15 * 60;

export function getLoginRateLimiter(): RateLimiter {
  if (!globalThis.__noxusLoginRateLimiter) {
    // 5 login attempts per 15 minutes
    globalThis.__noxusLoginRateLimiter = new InMemoryRateLimiter(
      LOGIN_MAX_ATTEMPTS,
      LOGIN_WINDOW_SECONDS,
    );
  }
  return globalThis.__noxusLoginRateLimiter;
}

export async function checkPersistentLoginRateLimit(key: string): Promise<RateLimitResult> {
  if (!isDatabaseConfigured()) {
    return getLoginRateLimiter().check(key);
  }

  try {
    const pool = getDbPool();
    const res = await pool.query<{ count: number; retry_after: number }>(
      `INSERT INTO security_rate_limits (key, count, reset_at)
       VALUES ($1, 1, NOW() + make_interval(secs => $2))
       ON CONFLICT (key) DO UPDATE SET
         count = CASE
           WHEN security_rate_limits.reset_at <= NOW() THEN 1
           ELSE security_rate_limits.count + 1
         END,
         reset_at = CASE
           WHEN security_rate_limits.reset_at <= NOW() THEN NOW() + make_interval(secs => $2)
           ELSE security_rate_limits.reset_at
         END
       RETURNING
         count,
         GREATEST(1, CEIL(EXTRACT(EPOCH FROM (reset_at - NOW()))))::int AS retry_after`,
      [key, LOGIN_WINDOW_SECONDS],
    );

    if (Math.random() < 0.05) {
      void pool
        .query(`DELETE FROM security_rate_limits WHERE reset_at < NOW() - INTERVAL '1 hour'`)
        .catch(() => {});
    }

    const row = res.rows[0];
    if (!row) {
      return getLoginRateLimiter().check(key);
    }

    if (row.count > LOGIN_MAX_ATTEMPTS) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, row.retry_after),
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, LOGIN_MAX_ATTEMPTS - row.count),
      retryAfterSeconds: Math.max(1, row.retry_after),
    };
  } catch {
    return getLoginRateLimiter().check(key);
  }
}

export async function resetPersistentLoginRateLimit(key: string): Promise<void> {
  getLoginRateLimiter().reset(key);
  if (!isDatabaseConfigured()) {
    return;
  }

  try {
    await getDbPool().query(`DELETE FROM security_rate_limits WHERE key = $1`, [key]);
  } catch {
    // Non-fatal fallback
  }
}

export function getAdminApiRateLimiter(): RateLimiter {
  if (!globalThis.__noxusAdminApiRateLimiter) {
    // 60 admin API requests per minute
    globalThis.__noxusAdminApiRateLimiter = new InMemoryRateLimiter(60, 60);
  }
  return globalThis.__noxusAdminApiRateLimiter;
}

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const first = vercelForwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  return "127.0.0.1";
}
