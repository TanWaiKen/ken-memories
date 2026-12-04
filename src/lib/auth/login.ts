import type { Db } from "../db/types";
import { clearFailedLogins, failedLoginsSince, pruneLoginAttempts, recordFailedLogin } from "../repo/loginAttempts";
import { verifyPassword } from "./password";
import { evaluateRateLimit, lookbackStart, RETENTION_MS } from "./rateLimit";
import { createSessionToken } from "./session";

export interface LoginDeps {
  db: Db;
  passwordHash: string;
  sessionSecret: string;
  now?: Date;
}

export type LoginResult =
  | { ok: true; token: string }
  | { ok: false; reason: "blocked"; retryAfterMs: number }
  | { ok: false; reason: "invalid" };

/**
 * One sign-in attempt (FR1.1, FR1.3): refuse while the address is blocked,
 * otherwise check the password, remember a failure, or issue a session token.
 */
export async function attemptLogin(deps: LoginDeps, ip: string, password: string): Promise<LoginResult> {
  const now = deps.now ?? new Date();
  const failures = await failedLoginsSince(deps.db, ip, lookbackStart(now));
  const limit = evaluateRateLimit(failures, now);
  if (limit.blocked) return { ok: false, reason: "blocked", retryAfterMs: limit.retryAfterMs };

  await pruneLoginAttempts(deps.db, new Date(now.getTime() - RETENTION_MS));

  const valid = await verifyPassword(password, deps.passwordHash);
  if (!valid) {
    await recordFailedLogin(deps.db, ip, now);
    return { ok: false, reason: "invalid" };
  }

  await clearFailedLogins(deps.db, ip);
  return { ok: true, token: await createSessionToken(deps.sessionSecret, now) };
}
