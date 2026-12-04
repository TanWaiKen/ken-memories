/** FR1.3: 5 failures from one address within 15 minutes block sign-in for 15 minutes. */
export const MAX_FAILURES = 5;
export const FAILURE_WINDOW_MS = 15 * 60 * 1000;
export const BLOCK_MS = 15 * 60 * 1000;
/** Failures older than this can no longer cause a block, so they need not be read. */
export const LOOKBACK_MS = FAILURE_WINDOW_MS + BLOCK_MS;
/** Attempts older than a day are deleted (plan Assumptions). */
export const RETENTION_MS = 24 * 60 * 60 * 1000;

export interface RateLimitState {
  blocked: boolean;
  /** Milliseconds until sign-in is allowed again; 0 when not blocked. */
  retryAfterMs: number;
}

/**
 * Decides whether an address is blocked from its recent failure times. A block
 * starts at any failure that completes 5 failures within 15 minutes and lasts
 * 15 minutes from that failure.
 */
export function evaluateRateLimit(failures: readonly Date[], now: Date): RateLimitState {
  const times = failures.map((date) => date.getTime()).sort((a, b) => a - b);
  let blockedUntil = 0;
  for (let i = MAX_FAILURES - 1; i < times.length; i += 1) {
    if (times[i] - times[i - (MAX_FAILURES - 1)] <= FAILURE_WINDOW_MS) {
      blockedUntil = Math.max(blockedUntil, times[i] + BLOCK_MS);
    }
  }
  const retryAfterMs = Math.max(0, blockedUntil - now.getTime());
  return { blocked: retryAfterMs > 0, retryAfterMs };
}

export function lookbackStart(now: Date): Date {
  return new Date(now.getTime() - LOOKBACK_MS);
}

/** Client address as seen by the host; Vercel sets x-forwarded-for itself. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded.slice(0, 64);
  const real = headers.get("x-real-ip")?.trim();
  return real ? real.slice(0, 64) : "unknown";
}
