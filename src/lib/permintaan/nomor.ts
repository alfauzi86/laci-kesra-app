import "server-only";

import { getPrisma } from "@/lib/prisma";

export const NOMOR_PREFIX = "PRM";
const NOMOR_PATTERN = /^PRM-(\d{4})(\d{2})-(\d{3,})$/;

/** Mengambil periode YYYYMM dari tanggal ISO (YYYY-MM-DD). */
export function periodeFromIsoDate(tanggalIso: string): string {
  return tanggalIso.slice(0, 7).replace("-", "");
}

export function formatNomorPermintaan(periode: string, urutan: number): string {
  return `${NOMOR_PREFIX}-${periode}-${String(urutan).padStart(3, "0")}`;
}

export function parseNomorPermintaan(
  nomor: string,
): { periode: string; urutan: number } | null {
  const match = NOMOR_PATTERN.exec(nomor.trim());

  if (!match) {
    return null;
  }

  const tahun = Number(match[1]);
  const bulan = Number(match[2]);
  const urutan = Number(match[3]);

  if (
    tahun < 1 ||
    bulan < 1 ||
    bulan > 12 ||
    !Number.isSafeInteger(urutan) ||
    urutan < 1
  ) {
    return null;
  }

  return {
    periode: `${match[1]}${match[2]}`,
    urutan,
  };
}

/**
 * Nomor berikutnya untuk satu periode bulan (YYYYMM).
 * Urutan dihitung dari nomor terbesar yang sudah tercatat pada periode tersebut
 * langsung di database agar tidak perlu memuat seluruh baris.
 */
export async function getNextNomorUntukPeriode(
  periode: string,
): Promise<string> {
  const prefix = `${NOMOR_PREFIX}-${periode}-`;
  const rows = await getPrisma().$queryRaw<Array<{ urutan: number | null }>>`
    SELECT MAX(CAST(SPLIT_PART("nomor", '-', 3) AS INTEGER)) AS "urutan"
    FROM "Permintaan"
    WHERE "nomor" LIKE ${`${prefix}%`}
      AND SPLIT_PART("nomor", '-', 3) ~ '^[0-9]+$'
  `;

  const urutanTerakhir = Number(rows[0]?.urutan ?? 0);

  return formatNomorPermintaan(
    periode,
    Number.isFinite(urutanTerakhir) && urutanTerakhir > 0 ? urutanTerakhir + 1 : 1,
  );
}

export async function getNextNomorPermintaan(
  tanggalIso: string,
): Promise<string> {
  return getNextNomorUntukPeriode(periodeFromIsoDate(tanggalIso));
}
