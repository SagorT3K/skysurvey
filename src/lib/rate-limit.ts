/**
 * Bounded in-memory sliding-window rate limiter.
 * Protects auth, redemption, and refresh endpoints from burst abuse per serverless instance.
 */

type Bucket = {
  timestamps: number[];
  lastSeen: number;
};

const MAX_BUCKETS = 5000;
const store = new Map<string, Bucket>();

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
};

function evictIfNeeded(now: number, windowMs: number) {
  if (store.size < MAX_BUCKETS) return;
  for (const [k, v] of store) {
    if (now - v.lastSeen > windowMs) store.delete(k);
  }
  while (store.size >= MAX_BUCKETS) {
    const oldestKey = store.keys().next().value;
    if (!oldestKey) break;
    store.delete(oldestKey);
  }
}

export function checkRateLimit(
  key: string,
  opts: { limit: number; windowMs: number; now?: number },
): RateLimitResult {
  const now = opts.now ?? Date.now();
  const cutoff = now - opts.windowMs;

  evictIfNeeded(now, opts.windowMs);

  const existing = store.get(key);
  const recent = existing ? existing.timestamps.filter((t) => t > cutoff) : [];

  if (recent.length >= opts.limit) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + opts.windowMs - now) / 1000));
    store.set(key, { timestamps: recent, lastSeen: now });
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  recent.push(now);
  store.set(key, { timestamps: recent, lastSeen: now });
  return {
    allowed: true,
    remaining: Math.max(0, opts.limit - recent.length),
    retryAfterSec: 0,
  };
}

export function resetRateLimitsForTest() {
  store.clear();
}
