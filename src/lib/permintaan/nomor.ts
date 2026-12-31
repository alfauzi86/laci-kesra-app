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

  return {
    periode: `${match[1]}${match[2]}`,
    urutan: Number(match[3]),
  };
}

/**
 * Nomor berikutnya untuk satu periode bulan (YYYYMM).
 * Urutan dihitung dari nomor terbesar yang sudah tercatat pada periode tersebut.
 */
export async function getNextNomorUntukPeriode(
  periode: string,
): Promise<string> {
  const prefix = `${NOMOR_PREFIX}-${periode}-`;
  const rows = await getPrisma().permintaan.findMany({
    where: { nomor: { startsWith: prefix } },
    select: { nomor: true },
  });

  let urutanTerakhir = 0;

  for (const row of rows) {
    const parsed = parseNomorPermintaan(row.nomor);

    if (parsed && parsed.periode === periode) {
      urutanTerakhir = Math.max(urutanTerakhir, parsed.urutan);
    }
  }

  return formatNomorPermintaan(periode, urutanTerakhir + 1);
}

export async function getNextNomorPermintaan(
  tanggalIso: string,
): Promise<string> {
  return getNextNomorUntukPeriode(periodeFromIsoDate(tanggalIso));
}
