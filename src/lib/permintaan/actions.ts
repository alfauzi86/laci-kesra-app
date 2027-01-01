"use server";

import { getPrisma } from "@/lib/prisma";
import { consumeRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { isValidIsoDate, isoToUtcDate, todayIso } from "./date";
import { createKodeAkses, verifyKodeAkses } from "./access";
import {
  getNextNomorPermintaan,
  getNextNomorUntukPeriode,
  parseNomorPermintaan,
  periodeFromIsoDate,
} from "./nomor";
import {
  MAX_ITEMS_PER_PERMINTAAN,
  MAX_NAMA_PEGAWAI_LENGTH,
  type CancelPermintaanInput,
  type CancelPermintaanResult,
  type CreatePermintaanFieldErrors,
  type CreatePermintaanInput,
  type CreatePermintaanResult,
  type LacakPermintaanResult,
  type UpdatePermintaanByNomorInput,
  type UpdatePermintaanResult,
} from "./types";
import { recordAudit } from "@/lib/admin/audit";

const MAX_ATTEMPTS = 5;
const CREATE_RATE_LIMIT = 10;
const CREATE_RATE_WINDOW_MS = 10 * 60 * 1000;
const TRACK_RATE_LIMIT = 30;
const TRACK_RATE_WINDOW_MS = 10 * 60 * 1000;
const PREVIEW_RATE_LIMIT = 120;
const PREVIEW_RATE_WINDOW_MS = 10 * 60 * 1000;
const UPDATE_RATE_LIMIT = 10;
const CANCEL_RATE_LIMIT = 10;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export type PreviewNomorPermintaanResult =
  | { ok: true; nomor: string }
  | { ok: false };

/**
 * Menghitung pratinjau nomor permintaan untuk tanggal tertentu agar nomor
 * yang tampil di formulir sesuai periode tanggal yang dipilih.
 */
export async function previewNomorPermintaan(input: {
  tanggal: string;
}): Promise<PreviewNomorPermintaanResult> {
  const rateLimit = consumeRateLimit(
    `permintaan:preview:${await getClientIp()}`,
    PREVIEW_RATE_LIMIT,
    PREVIEW_RATE_WINDOW_MS,
  );

  if (!rateLimit.allowed) {
    return { ok: false };
  }

  const tanggal =
    typeof input?.tanggal === "string" ? input.tanggal.trim() : "";

  if (!isValidIsoDate(tanggal) || tanggal > todayIso()) {
    return { ok: false };
  }

  const nomor = await getNextNomorPermintaan(tanggal);
  return { ok: true, nomor };
}

/**
 * Menyimpan permintaan beserta daftar barangnya dalam satu transaksi.
 * Validasi dilakukan ulang di server: tanggal tidak melebihi hari ini (WIB),
 * minimal satu barang, jumlah barang dibatasi, dan jumlah tiap barang tidak
 * melebihi stok tersedia. Nomor permintaan selalu dibuat di server.
 */
export async function createPermintaan(
  input: CreatePermintaanInput,
): Promise<CreatePermintaanResult> {
  const rateLimit = consumeRateLimit(
    `permintaan:create:${await getClientIp()}`,
    CREATE_RATE_LIMIT,
    CREATE_RATE_WINDOW_MS,
  );

  if (!rateLimit.allowed) {
    return {
      ok: false,
      message: `Terlalu banyak permintaan dikirim. Coba lagi dalam ${rateLimit.retryAfterSeconds} detik.`,
      fieldErrors: {},
    };
  }

  const raw = (input ?? {}) as Partial<CreatePermintaanInput>;
  const today = todayIso();
  const fieldErrors: CreatePermintaanFieldErrors = {};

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
  } else if (rawItems.length > MAX_ITEMS_PER_PERMINTAAN) {
    itemError = `Maksimal ${MAX_ITEMS_PER_PERMINTAAN} barang per permintaan.`;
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

  if (Object.keys(fieldErrors).length > 0) {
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
  const periode = periodeFromIsoDate(tanggal);
  let nomorTersimpan = "";
  let kodeAksesTersimpan = "";
  let saved = false;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      nomorTersimpan = await getNextNomorUntukPeriode(periode);
      kodeAksesTersimpan = createKodeAkses(nomorTersimpan);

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
        // Nomor sudah dipakai (mis. dua pengguna menyimpan bersamaan).
        // Coba lagi dengan nomor berikutnya pada periode yang sama.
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

  await recordAudit(
    { username: "pemohon", role: "PUBLIK" },
    {
      action: "permintaan.create",
      entityType: "Permintaan",
      entityId: nomorTersimpan,
      description: `Pemohon ${namaPegawai} mengajukan permintaan ${nomorTersimpan}.`,
      metadata: { itemCount: jumlahByItemId.size },
    },
  );

  return {
    ok: true,
    savedNomor: nomorTersimpan,
    kodeAkses: kodeAksesTersimpan,
    nextNomor,
    today,
  };
}

/**
 * Melacak status permintaan berdasarkan nomor. Tidak memerlukan login, tetapi
 * dibatasi rate limit agar nomor tidak bisa dienumerasi secara masif.
 */
export async function lacakPermintaan(input: {
  nomor: string;
  kodeAkses: string;
}): Promise<LacakPermintaanResult> {
  const rateLimit = consumeRateLimit(
    `permintaan:track:${await getClientIp()}`,
    TRACK_RATE_LIMIT,
    TRACK_RATE_WINDOW_MS,
  );

  if (!rateLimit.allowed) {
    return {
      ok: false,
      message: `Terlalu banyak percobaan pelacakan. Coba lagi dalam ${rateLimit.retryAfterSeconds} detik.`,
    };
  }

  const nomor =
    typeof input?.nomor === "string" ? input.nomor.trim().toUpperCase() : "";

  if (!nomor || !parseNomorPermintaan(nomor)) {
    return {
      ok: false,
      message: "Format nomor permintaan tidak valid. Contoh: PRM-202701-001.",
    };
  }

  if (!verifyKodeAkses(nomor, input?.kodeAkses)) {
    return {
      ok: false,
      message: "Nomor permintaan atau kode akses tidak sesuai.",
    };
  }

  const row = await getPrisma().permintaan.findUnique({
    where: { nomor },
    select: {
      nomor: true,
      tanggal: true,
      namaPegawai: true,
      status: true,
      catatan: true,
      diputuskanAt: true,
      items: {
        orderBy: { createdAt: "asc" },
        select: {
          itemId: true,
          jumlah: true,
          jumlahDisetujui: true,
          status: true,
          catatan: true,
          item: {
            select: {
              code: true,
              name: true,
              unit: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  if (!row) {
    return {
      ok: false,
      message: "Nomor permintaan atau kode akses tidak sesuai.",
    };
  }

  return {
    ok: true,
    data: {
      nomor: row.nomor,
      tanggal: row.tanggal,
      namaPegawai: row.namaPegawai,
      status: row.status,
      catatan: row.catatan,
      diputuskanAt: row.diputuskanAt,
      items: row.items.map((item) => ({
        itemId: item.itemId,
        code: item.item.code,
        name: item.item.name,
        unit: item.item.unit.name,
        jumlah: item.jumlah,
        jumlahDisetujui: item.jumlahDisetujui,
        status: item.status,
        catatan: item.catatan,
      })),
    },
  };
}

const PUBLIC_ACTION_ERROR =
  "Permintaan gagal diproses karena kendala pada server. Silakan coba lagi.";

/**
 * Mengubah data permintaan oleh pemohon selama status masih PENDING.
 * Validasinya sama dengan pembuatan permintaan (tanggal, pegawai aktif,
 * barang aktif, dan ketersediaan stok).
 */
export async function updatePermintaanByNomor(
  input: UpdatePermintaanByNomorInput,
): Promise<UpdatePermintaanResult> {
  const rateLimit = consumeRateLimit(
    `permintaan:update:${await getClientIp()}`,
    UPDATE_RATE_LIMIT,
    CREATE_RATE_WINDOW_MS,
  );

  if (!rateLimit.allowed) {
    return {
      ok: false,
      message: `Terlalu banyak perubahan dikirim. Coba lagi dalam ${rateLimit.retryAfterSeconds} detik.`,
      fieldErrors: {},
    };
  }

  const raw = (input ?? {}) as Partial<UpdatePermintaanByNomorInput>;
  const nomor =
    typeof raw.nomor === "string" ? raw.nomor.trim().toUpperCase() : "";

  if (!nomor || !parseNomorPermintaan(nomor)) {
    return {
      ok: false,
      message: "Format nomor permintaan tidak valid. Contoh: PRM-202701-001.",
      fieldErrors: {},
    };
  }

  if (!verifyKodeAkses(nomor, raw.kodeAkses)) {
    return {
      ok: false,
      message: "Nomor permintaan atau kode akses tidak sesuai.",
      fieldErrors: {},
    };
  }

  const today = todayIso();
  const fieldErrors: CreatePermintaanFieldErrors = {};
  const tanggal = typeof raw.tanggal === "string" ? raw.tanggal.trim() : "";

  if (!tanggal) {
    fieldErrors.tanggal = "Tanggal permintaan wajib diisi.";
  } else if (!isValidIsoDate(tanggal)) {
    fieldErrors.tanggal = "Format tanggal permintaan tidak valid.";
  } else if (tanggal > today) {
    fieldErrors.tanggal = "Tanggal permintaan tidak boleh melebihi hari ini.";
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
  } else if (rawItems.length > MAX_ITEMS_PER_PERMINTAAN) {
    itemError = `Maksimal ${MAX_ITEMS_PER_PERMINTAAN} barang per permintaan.`;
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

  if (Object.keys(fieldErrors).length > 0) {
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

  try {
    await prisma.$transaction(async (tx) => {
      const lockedRows = await tx.$queryRaw<
        Array<{ id: string; status: string }>
      >`
        SELECT "id", "status"
        FROM "Permintaan"
        WHERE "nomor" = ${nomor}
        FOR UPDATE
      `;
      const current = lockedRows[0];

      if (!current) {
        throw new Error("NOT_FOUND");
      }

      if (current.status !== "PENDING") {
        throw new Error("NOT_PENDING");
      }

      await tx.permintaanItem.deleteMany({
        where: { permintaanId: current.id },
      });

      await tx.permintaan.update({
        where: { id: current.id },
        data: {
          tanggal: isoToUtcDate(tanggal),
          namaPegawai,
          items: {
            create: [...jumlahByItemId.entries()].map(([itemId, jumlah]) => ({
              itemId,
              jumlah,
            })),
          },
        },
      });
    });
  } catch (error) {
    const marker = error instanceof Error ? error.message : "";

    if (marker === "NOT_FOUND") {
      return {
        ok: false,
        message: "Permintaan dengan nomor tersebut tidak ditemukan.",
        fieldErrors: {},
      };
    }

    if (marker === "NOT_PENDING") {
      return {
        ok: false,
        message:
          "Permintaan hanya dapat diubah selama statusnya masih menunggu.",
        fieldErrors: {},
      };
    }

    console.error("updatePermintaanByNomor gagal:", error);
    return { ok: false, message: PUBLIC_ACTION_ERROR, fieldErrors: {} };
  }

  await recordAudit(
    { username: "pemohon", role: "PUBLIK" },
    {
      action: "permintaan.update",
      entityType: "Permintaan",
      entityId: nomor,
      description: `Pemohon ${namaPegawai} mengubah permintaan ${nomor}.`,
      metadata: { itemCount: jumlahByItemId.size },
    },
  );

  return { ok: true, message: `Permintaan ${nomor} berhasil diperbarui.` };
}

/** Membatalkan permintaan oleh pemohon selama status masih PENDING. */
export async function cancelPermintaanByNomor(
  input: CancelPermintaanInput,
): Promise<CancelPermintaanResult> {
  const rateLimit = consumeRateLimit(
    `permintaan:cancel:${await getClientIp()}`,
    CANCEL_RATE_LIMIT,
    CREATE_RATE_WINDOW_MS,
  );

  if (!rateLimit.allowed) {
    return {
      ok: false,
      message: `Terlalu banyak permintaan pembatalan. Coba lagi dalam ${rateLimit.retryAfterSeconds} detik.`,
    };
  }

  const nomor =
    typeof input?.nomor === "string" ? input.nomor.trim().toUpperCase() : "";

  if (!nomor || !parseNomorPermintaan(nomor)) {
    return {
      ok: false,
      message: "Format nomor permintaan tidak valid. Contoh: PRM-202701-001.",
    };
  }

  if (!verifyKodeAkses(nomor, input?.kodeAkses)) {
    return {
      ok: false,
      message: "Nomor permintaan atau kode akses tidak sesuai.",
    };
  }

  try {
    await getPrisma().$transaction(async (tx) => {
      const lockedRows = await tx.$queryRaw<
        Array<{ id: string; status: string; namaPegawai: string }>
      >`
        SELECT "id", "status", "namaPegawai"
        FROM "Permintaan"
        WHERE "nomor" = ${nomor}
        FOR UPDATE
      `;
      const current = lockedRows[0];

      if (!current) {
        throw new Error("NOT_FOUND");
      }

      if (current.status !== "PENDING") {
        throw new Error("NOT_PENDING");
      }

      await tx.permintaanItem.updateMany({
        where: { permintaanId: current.id, status: "PENDING" },
        data: { status: "UNFULFILLED", jumlahDisetujui: 0 },
      });

      await tx.permintaan.update({
        where: { id: current.id },
        data: {
          status: "CANCELLED",
          diputuskanAt: new Date(),
          diputuskanOleh: "pemohon",
          catatan: "Dibatalkan oleh pemohon",
        },
      });

      await tx.auditLog.create({
        data: {
          actor: "pemohon",
          actorRole: "PUBLIK",
          action: "permintaan.cancel",
          entityType: "Permintaan",
          entityId: nomor,
          description: `Pemohon ${current.namaPegawai} membatalkan permintaan ${nomor}.`,
        },
      });
    });
  } catch (error) {
    const marker = error instanceof Error ? error.message : "";

    if (marker === "NOT_FOUND") {
      return {
        ok: false,
        message: "Permintaan dengan nomor tersebut tidak ditemukan.",
      };
    }

    if (marker === "NOT_PENDING") {
      return {
        ok: false,
        message:
          "Permintaan hanya dapat dibatalkan selama statusnya masih menunggu.",
      };
    }

    console.error("cancelPermintaanByNomor gagal:", error);
    return { ok: false, message: PUBLIC_ACTION_ERROR };
  }

  return { ok: true, message: `Permintaan ${nomor} berhasil dibatalkan.` };
}
