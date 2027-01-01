import "server-only";

import { headers } from "next/headers";

/**
 * Mengambil alamat IP klien dari header proxy. Nilai hanya dipakai sebagai
 * kunci rate limiting, bukan untuk otorisasi.
 */
export async function getClientIp(): Promise<string> {
  const headerStore = await headers();
  const forwardedFor = headerStore.get("x-forwarded-for");

  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }

  return headerStore.get("x-real-ip")?.trim() || "unknown";
}
