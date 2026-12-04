import bcrypt from "bcryptjs";
import { ConfigError } from "../errors";

/** bcrypt only reads the first 72 bytes; longer input is refused outright. */
export const MAX_PASSWORD_LENGTH = 200;

const BCRYPT_HASH = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

export function isBcryptHash(value: string): boolean {
  return BCRYPT_HASH.test(value);
}

/**
 * True only when the password matches the configured owner hash (FR1.1).
 * A malformed hash is a configuration mistake and is reported, not hidden.
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!isBcryptHash(hash)) {
    throw new ConfigError("OWNER_PASSWORD_HASH is not a valid bcrypt hash.");
  }
  if (typeof password !== "string" || password.length === 0 || password.length > MAX_PASSWORD_LENGTH) {
    return false;
  }
  return bcrypt.compare(password, hash);
}

export async function hashPassword(password: string, rounds = 12): Promise<string> {
  return bcrypt.hash(password, rounds);
}
