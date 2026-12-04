import { ConfigError } from "./errors";

/**
 * Secrets come only from environment variables (NFR7). These getters fail
 * fast with a clear message instead of running with a missing secret.
 */

export const MIN_SECRET_LENGTH = 32;

export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new ConfigError(
      `SESSION_SECRET must be set to a random value of at least ${MIN_SECRET_LENGTH} characters (run "npm run hash-password").`,
    );
  }
  return secret;
}

export function getOwnerPasswordHash(): string {
  const hash = process.env.OWNER_PASSWORD_HASH?.trim();
  if (!hash) {
    throw new ConfigError('OWNER_PASSWORD_HASH is not set (run "npm run hash-password").');
  }
  return hash;
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}
