import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

const KODE_LENGTH = 8;
const KODE_PATTERN = /^[0-9A-F]{8}$/;

/**
 * Kode akses pemohon diturunkan secara deterministik dari nomor permintaan
 * dan rahasia server. Kode tidak disimpan di basis data, tetapi tidak dapat
 * ditebak tanpa rahasia server.
 */
function getAccessSecret(): string | null {
  const secret =
    process.env.PERMINTAAN_ACCESS_SECRET?.trim() ||
    process.env.ADMIN_SESSION_SECRET?.trim();

  return secret && secret.length > 0 ? secret : null;
}

export function createKodeAkses(nomor: string): string {
  const secret = getAccessSecret();

  if (!secret) {
    throw new Error(
      "PERMINTAAN_ACCESS_SECRET atau ADMIN_SESSION_SECRET belum diatur.",
    );
  }

  return createHmac("sha256", secret)
    .update(nomor.trim().toUpperCase())
    .digest("hex")
    .slice(0, KODE_LENGTH)
    .toUpperCase();
}

/**
 * Versi aman untuk ditampilkan di UI server: mengembalikan null bila
 * rahasia server belum diatur, bukan melempar error.
 */
export function getKodeAkses(nomor: string): string | null {
  try {
    return createKodeAkses(nomor);
  } catch {
    return null;
  }
}

export function normalizeKodeAkses(kode: unknown): string {
  if (typeof kode !== "string") {
    return "";
  }

  return kode.replace(/[^0-9a-fA-F]/g, "").toUpperCase();
}

export function verifyKodeAkses(nomor: string, kode: unknown): boolean {
  const normalized = normalizeKodeAkses(kode);

  if (!KODE_PATTERN.test(normalized)) {
    return false;
  }

  let expected: string;

  try {
    expected = createKodeAkses(nomor);
  } catch {
    return false;
  }

  const actualBuffer = Buffer.from(normalized);
  const expectedBuffer = Buffer.from(expected);

  return (
    actualBuffer.length === expectedBuffer.length &&
    timingSafeEqual(actualBuffer, expectedBuffer)
  );
}
