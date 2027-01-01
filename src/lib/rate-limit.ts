import "server-only";

type Bucket = {
  count: number;
  resetAt: number;
};

type RateLimitStore = Map<string, Bucket>;

const globalForRateLimit = globalThis as typeof globalThis & {
  __laciKesraRateLimitStore?: RateLimitStore;
};

const store: RateLimitStore =
  globalForRateLimit.__laciKesraRateLimitStore ?? new Map();

globalForRateLimit.__laciKesraRateLimitStore = store;

const MAX_TRACKED_KEYS = 5000;

function pruneExpired(now: number) {
  if (store.size < MAX_TRACKED_KEYS) {
    return;
  }

  for (const [key, bucket] of store) {
    if (bucket.resetAt <= now) {
      store.delete(key);
    }
  }
}

/**
 * Pastikan masih ada ruang untuk key baru. Jika setelah pembersihan bucket
 * kedaluwarsa penyimpanan tetap penuh, eviksi bucket dengan waktu reset
 * paling awal agar ukuran map selalu terbatas.
 */
function ensureCapacity(now: number) {
  if (store.size < MAX_TRACKED_KEYS) {
    return;
  }

  pruneExpired(now);

  if (store.size < MAX_TRACKED_KEYS) {
    return;
  }

  const oldest = [...store.entries()].sort(
    (a, b) => a[1].resetAt - b[1].resetAt,
  );
  const excess = store.size - MAX_TRACKED_KEYS + 1;

  for (let index = 0; index < excess && index < oldest.length; index += 1) {
    store.delete(oldest[index][0]);
  }
}

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

/**
 * Rate limiter fixed-window sederhana di memori proses.
 * Cukup untuk menahan spam/brute force pada satu instance; untuk deployment
 * multi-instance sebaiknya diganti penyimpanan bersama (mis. Redis).
 */
export function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const bucket = store.get(key);

  if (!bucket || bucket.resetAt <= now) {
    ensureCapacity(now);
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSeconds: 0 };
  }

  if (bucket.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - bucket.count),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimit(key: string) {
  store.delete(key);
}
