"use server";

import { getPrisma } from "@/lib/prisma";
import { isValidIsoDate, isoToUtcDate, todayIso } from "./date";
import {
  getNextNomorPermintaan,
  getNextNomorUntukPeriode,
  parseNomorPermintaan,
} from "./nomor";
import {
  MAX_NAMA_PEGAWAI_LENGTH,
  type CreatePermintaanFieldErrors,
  type CreatePermintaanInput,
  type CreatePermintaanResult,
} from "./types";

const MAX_ATTEMPTS = 5;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === "P2002"
  );
}

/**
 * Menyimpan permintaan beserta daftar barangnya dalam satu transaksi.
 * Validasi dilakukan ulang di server: tanggal tidak melebihi hari ini (WIB),
 * minimal satu barang, dan jumlah tiap barang tidak melebihi stok tersedia.
 */
export async function createPermintaan(
  input: CreatePermintaanInput,
): Promise<CreatePermintaanResult> {
  const raw = (input ?? {}) as Partial<CreatePermintaanInput>;
  const today = todayIso();
  const fieldErrors: CreatePermintaanFieldErrors = {};

  const nomor = typeof raw.nomor === "string" ? raw.nomor.trim() : "";
  const parsedNomor = parseNomorPermintaan(nomor);

  if (!parsedNomor) {
    fieldErrors.nomor = "Nomor permintaan tidak valid. Muat ulang halaman.";
  }

  const tanggal = typeof raw.tanggal === "string" ? raw.tanggal.trim() : "";

  if (!tanggal) {
    fieldErrors.tanggal = "Tanggal permintaan wajib diisi.";
  } else if (!isValidIsoDate(tanggal)) {
    fieldErrors.tanggal = "Format tanggal permintaan tidak valid.";
  } else if (tanggal > today) {
    fieldErrors.tanggal =
      "Tanggal permintaan tidak boleh melebihi hari ini.";
  }

  const namaPegawai =
    typeof raw.namaPegawai === "string" ? raw.namaPegawai.trim() : "";

  if (!namaPegawai) {
    fieldErrors.namaPegawai = "Nama pegawai wajib diisi.";
  } else if (namaPegawai.length > MAX_NAMA_PEGAWAI_LENGTH) {
    fieldErrors.namaPegawai = `Nama pegawai maksimal ${MAX_NAMA_PEGAWAI_LENGTH} karakter.`;
  }

  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const jumlahByItemId = new Map<string, number>();
  let itemError: string | undefined;

  if (rawItems.length === 0) {
    itemError = "Tambahkan minimal satu barang ke daftar permintaan.";
  } else {
    for (const rawItem of rawItems) {
      const itemId =
        typeof rawItem?.itemId === "string" ? rawItem.itemId.trim() : "";
      const jumlah = rawItem?.jumlah;

      if (!itemId) {
        itemError = "Ada data barang yang tidak valid.";
        break;
      }

      if (
        typeof jumlah !== "number" ||
        !Number.isInteger(jumlah) ||
        jumlah < 1
      ) {
        itemError = "Jumlah setiap barang minimal 1.";
        break;
      }

      if (jumlahByItemId.has(itemId)) {
        itemError = "Barang yang sama tidak boleh ditambahkan dua kali.";
        break;
      }

      jumlahByItemId.set(itemId, jumlah);
    }
  }

  if (itemError) {
    fieldErrors.items = itemError;
  }

  if (Object.keys(fieldErrors).length > 0 || !parsedNomor) {
    return {
      ok: false,
      message: "Periksa kembali data permintaan.",
      fieldErrors,
    };
  }

  const prisma = getPrisma();
  const [employee, dbItems] = await Promise.all([
    prisma.employee.findFirst({
      where: { name: namaPegawai, active: true },
      select: { id: true },
    }),
    prisma.item.findMany({
      where: { id: { in: [...jumlahByItemId.keys()] }, active: true },
      select: { id: true, name: true, unit: { select: { name: true } }, stock: true },
    }),
  ]);
  const itemById = new Map(
    dbItems.map((item) => [item.id, { ...item, unit: item.unit.name }]),
  );

  if (!employee) {
    return {
      ok: false,
      message: "Nama pegawai tidak ditemukan atau sudah tidak aktif.",
      fieldErrors: {
        namaPegawai:
          "Pilih nama pegawai yang tersedia. Muat ulang halaman lalu coba lagi.",
      },
    };
  }

  for (const [itemId, jumlah] of jumlahByItemId) {
    const item = itemById.get(itemId);

    if (!item) {
      return {
        ok: false,
        message: "Ada barang yang tidak ditemukan.",
        fieldErrors: {
          items:
            "Ada barang yang tidak ditemukan. Muat ulang halaman lalu coba lagi.",
        },
      };
    }

    if (item.stock <= 0) {
      return {
        ok: false,
        message: `Stok ${item.name} sedang habis.`,
        fieldErrors: {
          items: `Stok ${item.name} sedang habis. Hapus barang tersebut dari daftar.`,
        },
      };
    }

    if (jumlah > item.stock) {
      return {
        ok: false,
        message: `Jumlah ${item.name} melebihi sisa stok.`,
        fieldErrors: {
          items: `Jumlah ${item.name} melebihi sisa stok (${item.stock} ${item.unit}).`,
        },
      };
    }
  }

  const tanggalDate = isoToUtcDate(tanggal);
  let nomorTersimpan = nomor;
  let saved = false;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      await prisma.permintaan.create({
        data: {
          nomor: nomorTersimpan,
          tanggal: tanggalDate,
          namaPegawai,
          items: {
            create: [...jumlahByItemId.entries()].map(([itemId, jumlah]) => ({
              itemId,
              jumlah,
            })),
          },
        },
      });
      saved = true;
      break;
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        // Nomor sudah dipakai (mis. dua pengguna membuka form bersamaan).
        // Ambil nomor berikutnya pada periode yang sama lalu coba lagi.
        nomorTersimpan = await getNextNomorUntukPeriode(parsedNomor.periode);
        continue;
      }

      return {
        ok: false,
        message:
          "Permintaan gagal disimpan karena kendala pada server. Silakan coba lagi.",
        fieldErrors: {},
      };
    }
  }

  if (!saved) {
    return {
      ok: false,
      message:
        "Nomor permintaan sedang digunakan. Silakan coba simpan sekali lagi.",
      fieldErrors: {},
    };
  }

  const nextNomor = await getNextNomorPermintaan(today);

  return {
    ok: true,
    savedNomor: nomorTersimpan,
    nextNomor,
    today,
  };
}
