interface Bucket {
  timestamps: number[];
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Lightweight in-memory sliding-window rate limiter.
 *
 * Production note for Vercel / multi-instance serverless:
 * Each cold isolate holds its own Map, so pair this with an edge/shared store
 * (e.g. Upstash Redis or a Postgres counter table) for strict global quotas.
 */
const store = new Map<string, Bucket>();

const MAX_STORE_ENTRIES = 5000;

function pruneExpired(now: number, windowMs: number) {
  if (store.size < MAX_STORE_ENTRIES) return;
  for (const [key, bucket] of store.entries()) {
    const fresh = bucket.timestamps.filter((t) => now - t < windowMs);
    if (fresh.length === 0) {
      store.delete(key);
    } else {
      bucket.timestamps = fresh;
    }
  }
}

export function checkRateLimit(
  key: string,
  options: { maxRequests: number; windowMs: number }
): RateLimitResult {
  const now = Date.now();
  pruneExpired(now, options.windowMs);

  const existing = store.get(key);
  const recent = existing
    ? existing.timestamps.filter((t) => now - t < options.windowMs)
    : [];

  if (recent.length >= options.maxRequests) {
    const oldest = recent[0];
    const retryAfterMs = Math.max(1000, options.windowMs - (now - oldest));
    store.set(key, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  recent.push(now);
  store.set(key, { timestamps: recent });

  return {
    allowed: true,
    remaining: Math.max(0, options.maxRequests - recent.length),
    retryAfterSeconds: 0,
  };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}
