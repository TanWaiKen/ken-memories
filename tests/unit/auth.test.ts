import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { attemptLogin } from "@/lib/auth/login";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { evaluateRateLimit } from "@/lib/auth/rateLimit";
import {
  clearedSessionCookie,
  createSessionToken,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  sessionCookie,
  verifySessionToken,
} from "@/lib/auth/session";
import { ConfigError } from "@/lib/errors";
import { createTestDb, type TestDb } from "../helpers";

const PASSWORD = "correct horse battery staple";
const secret = randomBytes(32).toString("hex");
let hash: string;

beforeAll(async () => {
  hash = await hashPassword(PASSWORD, 4);
});

describe("password check (FR1.1)", () => {
  it("verifies the correct password and refuses a wrong one", async () => {
    expect(await verifyPassword(PASSWORD, hash)).toBe(true);
    expect(await verifyPassword("wrong password", hash)).toBe(false);
    expect(await verifyPassword("", hash)).toBe(false);
  });

  it("reports a malformed owner hash as a configuration error", async () => {
    await expect(verifyPassword(PASSWORD, "not-a-hash")).rejects.toBeInstanceOf(ConfigError);
  });
});

describe("session tokens (FR1.1, D2)", () => {
  it("accepts a fresh token and refuses it after 30 days", async () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const token = await createSessionToken(secret, now);
    expect(await verifySessionToken(token, secret, now)).toBe(true);
    const later = new Date(now.getTime() + (SESSION_MAX_AGE_SECONDS + 60) * 1000);
    expect(await verifySessionToken(token, secret, later)).toBe(false);
  });

  it("refuses a tampered token, a token signed with another secret, and no token", async () => {
    const token = await createSessionToken(secret);
    expect(await verifySessionToken(`${token}x`, secret)).toBe(false);
    expect(await verifySessionToken(token, randomBytes(32).toString("hex"))).toBe(false);
    expect(await verifySessionToken(undefined, secret)).toBe(false);
  });

  it("uses an HTTP-only, SameSite=Lax, 30-day cookie", () => {
    expect(sessionCookie("t", true)).toMatchObject({
      name: SESSION_COOKIE,
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      maxAge: 30 * 24 * 60 * 60,
    });
  });
});

describe("sign-out (FR1.4)", () => {
  it("produces an empty, already-expired session cookie", () => {
    expect(clearedSessionCookie(false)).toMatchObject({ name: SESSION_COOKIE, value: "", maxAge: 0, httpOnly: true });
  });
});

describe("rate limit (FR1.3)", () => {
  const start = new Date("2026-05-01T10:00:00Z");
  const minutes = (n: number) => new Date(start.getTime() + n * 60_000);

  it("blocks after 5 failures within 15 minutes and allows again 15 minutes later", () => {
    const failures = [0, 1, 2, 3, 4].map(minutes);
    expect(evaluateRateLimit(failures.slice(0, 4), minutes(5)).blocked).toBe(false);
    expect(evaluateRateLimit(failures, minutes(5))).toMatchObject({ blocked: true });
    expect(evaluateRateLimit(failures, minutes(18)).blocked).toBe(true);
    expect(evaluateRateLimit(failures, minutes(19.01)).blocked).toBe(false);
  });

  it("does not block 5 failures spread over more than 15 minutes", () => {
    const spread = [0, 4, 8, 12, 16].map(minutes);
    expect(evaluateRateLimit(spread, minutes(16)).blocked).toBe(false);
  });

  describe("sign-in attempts", () => {
    let t: TestDb;
    beforeAll(async () => {
      t = await createTestDb();
    });
    afterAll(async () => {
      await t.close();
    });

    it("blocks the sixth attempt within 15 minutes, even with the right password", async () => {
      const deps = (at: Date) => ({ db: t.db, passwordHash: hash, sessionSecret: secret, now: at });
      for (let i = 0; i < 5; i += 1) {
        expect(await attemptLogin(deps(minutes(i)), "10.0.0.1", "nope")).toEqual({ ok: false, reason: "invalid" });
      }
      const sixth = await attemptLogin(deps(minutes(6)), "10.0.0.1", PASSWORD);
      expect(sixth).toMatchObject({ ok: false, reason: "blocked" });

      // Another address is not affected.
      expect((await attemptLogin(deps(minutes(6)), "10.0.0.2", PASSWORD)).ok).toBe(true);

      // 15 minutes after the fifth failure, sign-in works again.
      const later = await attemptLogin(deps(minutes(20)), "10.0.0.1", PASSWORD);
      expect(later.ok).toBe(true);
    });
  });
});
