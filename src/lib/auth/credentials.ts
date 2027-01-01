import { createHash, timingSafeEqual } from "node:crypto";

function safeEqual(value: string, expected: string): boolean {
  const valueHash = createHash("sha256").update(value).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(valueHash, expectedHash);
}

/**
 * Validasi kredensial admin di server. Mengembalikan false bila kredensial
 * belum dikonfigurasi melalui environment variable.
 */
export function verifyAdminCredentials(
  username: string,
  password: string,
): boolean {
  const expectedUsername = process.env.ADMIN_USERNAME;
  const expectedPassword = process.env.ADMIN_PASSWORD;

  if (!expectedUsername || !expectedPassword) {
    return false;
  }

  const usernameMatches = safeEqual(username, expectedUsername);
  const passwordMatches = safeEqual(password, expectedPassword);

  return usernameMatches && passwordMatches;
}

/** Nama admin aktif untuk dicatat sebagai pelaku keputusan. */
export function getAdminActor(): string {
  return process.env.ADMIN_USERNAME?.trim() || "admin";
}
