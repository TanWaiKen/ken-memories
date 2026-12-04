import { errors as joseErrors, jwtVerify, SignJWT } from "jose";
import { ConfigError } from "../errors";
import { MIN_SECRET_LENGTH } from "../env";

/** Name of the signed, HTTP-only session cookie (D2). */
export const SESSION_COOKIE = "klm_session";
/** Sessions last 30 days unless Ken signs out (FR1.1). */
export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

const ISSUER = "ken-life-memories";
const SUBJECT = "owner";

function keyFrom(secret: string): Uint8Array {
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new ConfigError(`SESSION_SECRET must be at least ${MIN_SECRET_LENGTH} characters.`);
  }
  return new TextEncoder().encode(secret);
}

/** Signs a session token valid for 30 days from `now`. */
export async function createSessionToken(secret: string, now: Date = new Date()): Promise<string> {
  const issuedAt = Math.floor(now.getTime() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setSubject(SUBJECT)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + SESSION_MAX_AGE_SECONDS)
    .sign(keyFrom(secret));
}

/**
 * True for a correctly signed, unexpired owner token. Expired, tampered or
 * malformed tokens are an expected outcome and give false; a missing or weak
 * secret is a configuration error and is thrown.
 */
export async function verifySessionToken(
  token: string | undefined | null,
  secret: string,
  now: Date = new Date(),
): Promise<boolean> {
  const key = keyFrom(secret);
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      issuer: ISSUER,
      subject: SUBJECT,
      currentDate: now,
    });
    return payload.sub === SUBJECT;
  } catch (error) {
    if (error instanceof joseErrors.JOSEError) return false;
    throw error;
  }
}

export interface SessionCookie {
  name: string;
  value: string;
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  path: "/";
  maxAge: number;
}

/** HTTP-only, SameSite=Lax, Secure in production, 30 days (FR1.1, D2). */
export function sessionCookie(token: string, secure: boolean): SessionCookie {
  return { name: SESSION_COOKIE, value: token, httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: SESSION_MAX_AGE_SECONDS };
}

/** An already-expired, empty session cookie: signing out ends the session at once (FR1.4). */
export function clearedSessionCookie(secure: boolean): SessionCookie {
  return { name: SESSION_COOKIE, value: "", httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 0 };
}
