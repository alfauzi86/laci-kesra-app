import "server-only";

import { isIP } from "node:net";
import { headers } from "next/headers";

/**
 * Mengambil alamat IP klien dari header proxy. Nilai hanya dipakai sebagai
 * kunci rate limiting, bukan untuk otorisasi.
 *
 * Entri paling kanan pada header `x-forwarded-for` dipakai karena entri itulah
 * yang ditambahkan oleh proxy terdekat; entri paling kiri dapat dipalsukan
 * langsung oleh klien. Header khusus platform (Vercel/Cloudflare) hanya
 * dipercaya bila aplikasi memang berjalan di platform tersebut, sehingga
 * header kiriman klien tidak bisa dipakai untuk melewati rate limit.
 */
function normalizeIp(value: string | null | undefined): string | null {
  const candidate = value?.trim();

  if (!candidate) {
    return null;
  }

  // Buang port jika ada, mis. "203.0.113.10:443" atau "[2001:db8::1]:443".
  const withoutPort = candidate.startsWith("[")
    ? candidate.replace(/^\[([^\]]+)\](?::\d+)?$/, "$1")
    : candidate.replace(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/, "$1");

  return isIP(withoutPort) ? withoutPort : null;
}

function getRightmostIp(headerValue: string | null): string | null {
  if (!headerValue) {
    return null;
  }

  const entries = headerValue
    .split(",")
    .map((entry) => normalizeIp(entry))
    .filter((entry): entry is string => entry !== null);

  return entries.length > 0 ? entries[entries.length - 1] : null;
}

export async function getClientIp(): Promise<string> {
  const headerStore = await headers();

  if (process.env.VERCEL === "1") {
    const vercelIp =
      getRightmostIp(headerStore.get("x-vercel-forwarded-for")) ??
      getRightmostIp(headerStore.get("x-forwarded-for"));

    if (vercelIp) {
      return vercelIp;
    }
  }

  if (process.env.CF_PAGES === "1") {
    const cloudflareIp = normalizeIp(headerStore.get("cf-connecting-ip"));

    if (cloudflareIp) {
      return cloudflareIp;
    }
  }

  // Di luar platform yang menyediakan header IP tepercaya, `x-forwarded-for`
  // dapat dikirim langsung oleh klien sehingga tidak boleh dipercaya. Aktifkan
  // TRUST_PROXY=1 hanya bila aplikasi berada di belakang reverse proxy yang
  // menimpa/menambahkan entri terkanan header tersebut.
  if (process.env.TRUST_PROXY === "1") {
    const proxyIp = getRightmostIp(headerStore.get("x-forwarded-for"));

    if (proxyIp) {
      return proxyIp;
    }
  }

  return "unknown";
}
