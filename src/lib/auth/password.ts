import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

const KEY_LENGTH = 64;
const ALGORITHM_PREFIX = "scrypt";

/**
 * Membuat hash kata sandi dengan scrypt dan salt acak.
 * Format tersimpan: scrypt$<saltHex>$<hashHex>.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return `${ALGORITHM_PREFIX}$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");

  if (parts.length !== 3 || parts[0] !== ALGORITHM_PREFIX) {
    return false;
  }

  const [, salt, hashHex] = parts;

  if (!salt || !hashHex) {
    return false;
  }

  try {
    const expected = Buffer.from(hashHex, "hex");

    if (expected.length !== KEY_LENGTH) {
      return false;
    }

    const actual = scryptSync(password, salt, KEY_LENGTH);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
