"use server";

import type { Prisma } from "@/generated/prisma/client";
import type { StockMovementType } from "@/generated/prisma/enums";
import { getAdminSession } from "@/lib/auth/session";
import { getPrisma } from "@/lib/prisma";
import {
  isValidIsoDate,
  isoToUtcDate,
  todayIso,
} from "@/lib/permintaan/date";
import { revalidateAdminViews } from "./revalidate";
import { slugify } from "./shared";
import type { AdminActionResult } from "./types";

const MAX_CATEGORY_NAME = 80;
const MAX_ITEM_CODE = 30;
const MAX_ITEM_NAME = 120;
const MAX_NOTE = 300;
const MAX_STOCK = 1_000_000_000;

class ActionError extends Error {}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === "P2002"
  );
}

async function ensureAdmin(): Promise<AdminActionResult | null> {
  const session = await getAdminSession();

  if (!session) {
    return {
      ok: false,
      message: "Sesi admin telah berakhir. Silakan masuk kembali.",
    };
  }

  return null;
}

function cleanText(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function cleanOptionalText(value: unknown): string | null {
  const text = typeof value === "string" ? value.trim() : "";
  return text.length > 0 ? text.slice(0, MAX_NOTE) : null;
}

function parseNonNegativeInt(value: unknown): number | null {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isInteger(number) && number >= 0 && number <= MAX_STOCK
    ? number
    : null;
}

/* ============================ KATEGORI ============================ */

export async function createCategory(input: {
  name: string;
}): Promise<AdminActionResult> {
  const authError = await ensureAdmin();
  if (authError) return authError;

  const name = cleanText(input?.name);

  if (!name) {
    return {
      ok: false,
      message: "Nama kategori wajib diisi.",
      fieldErrors: { name: "Nama kategori wajib diisi." },
    };
  }

  if (name.length > MAX_CATEGORY_NAME) {
    return {
      ok: false,
      message: `Nama kategori maksimal ${MAX_CATEGORY_NAME} karakter.`,
      fieldErrors: { name: `Maksimal ${MAX_CATEGORY_NAME} karakter.` },
    };
  }

  const baseSlug = slugify(name);

  if (!baseSlug) {
    return {
      ok: false,
      message: "Nama kategori harus mengandung huruf atau angka.",
      fieldErrors: { name: "Gunakan huruf atau angka." },
    };
  }

  try {
    const prisma = getPrisma();
    const duplicate = await prisma.category.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    });

    if (duplicate) {
      return {
        ok: false,
        message: "Kategori dengan nama tersebut sudah ada.",
        fieldErrors: { name: "Nama kategori sudah dipakai." },
      };
    }

    let slug = baseSlug;
    let suffix = 2;

    while (await prisma.category.findUnique({ where: { slug }, select: { id: true } })) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    await prisma.category.create({ data: { name, slug } });
    revalidateAdminViews();
    return { ok: true, message: `Kategori ${name} berhasil ditambahkan.` };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { ok: false, message: "Kategori dengan nama tersebut sudah ada." };
    }

    console.error("createCategory gagal:", error);
    return { ok: false, message: "Kategori gagal disimpan. Coba lagi." };
  }
}

export async function updateCategory(input: {
  id: string;
  name: string;
}): Promise<AdminActionResult> {
  const authError = await ensureAdmin();
  if (authError) return authError;

  const id = cleanText(input?.id);
  const name = cleanText(input?.name);

  if (!id) return { ok: false, message: "Data kategori tidak valid." };

  if (!name) {
    return {
      ok: false,
      message: "Nama kategori wajib diisi.",
      fieldErrors: { name: "Nama kategori wajib diisi." },
    };
  }

  if (name.length > MAX_CATEGORY_NAME) {
    return {
      ok: false,
      message: `Nama kategori maksimal ${MAX_CATEGORY_NAME} karakter.`,
      fieldErrors: { name: `Maksimal ${MAX_CATEGORY_NAME} karakter.` },
    };
  }

  try {
    const prisma = getPrisma();
    const existing = await prisma.category.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return { ok: false, message: "Kategori tidak ditemukan." };
    }

    const duplicate = await prisma.category.findFirst({
      where: {
        name: { equals: name, mode: "insensitive" },
        id: { not: id },
      },
      select: { id: true },
    });

    if (duplicate) {
      return {
        ok: false,
        message: "Kategori dengan nama tersebut sudah ada.",
        fieldErrors: { name: "Nama kategori sudah dipakai." },
      };
    }

    await prisma.category.update({ where: { id }, data: { name } });
    revalidateAdminViews();
    return { ok: true, message: `Kategori ${name} berhasil diperbarui.` };
  } catch (error) {
    console.error("updateCategory gagal:", error);
    return { ok: false, message: "Kategori gagal diperbarui. Coba lagi." };
  }
}

export async function deleteCategory(input: {
  id: string;
}): Promise<AdminActionResult> {
  const authError = await ensureAdmin();
  if (authError) return authError;

  const id = cleanText(input?.id);
  if (!id) return { ok: false, message: "Data kategori tidak valid." };

  try {
    const prisma = getPrisma();
    const category = await prisma.category.findUnique({
      where: { id },
      select: { id: true, name: true, _count: { select: { items: true } } },
    });

    if (!category) {
      return { ok: false, message: "Kategori tidak ditemukan." };
    }

    if (category._count.items > 0) {
      return {
        ok: false,
        message: `Kategori ${category.name} masih dipakai ${category._count.items} barang. Pindahkan barang terlebih dahulu.`,
      };
    }

    await prisma.category.delete({ where: { id } });
    revalidateAdminViews();
    return { ok: true, message: `Kategori ${category.name} berhasil dihapus.` };
  } catch (error) {
    console.error("deleteCategory gagal:", error);
    return { ok: false, message: "Kategori gagal dihapus. Coba lagi." };
  }
}

/* ============================== BARANG ============================== */

type ItemInput = {
  id?: string;
  code: string;
  name: string;
  categoryId: string;
  unitId: string;
  minimumStock: number | string;
  initialStock?: number | string;
};

function validateItemFields(input: ItemInput) {
  const code = cleanText(input?.code).toUpperCase();
  const name = cleanText(input?.name);
  const unitId = cleanText(input?.unitId);
  const categoryId = cleanText(input?.categoryId);
  const minimumStock = parseNonNegativeInt(input?.minimumStock);
  const fieldErrors: Record<string, string> = {};

  if (!code) {
    fieldErrors.code = "Kode barang wajib diisi.";
  } else if (code.length > MAX_ITEM_CODE) {
    fieldErrors.code = `Kode maksimal ${MAX_ITEM_CODE} karakter.`;
  } else if (!/^[A-Z0-9][A-Z0-9._/-]*$/.test(code)) {
    fieldErrors.code = "Gunakan huruf, angka, titik, garis miring, atau tanda hubung.";
  }

  if (!name) {
    fieldErrors.name = "Nama barang wajib diisi.";
  } else if (name.length > MAX_ITEM_NAME) {
    fieldErrors.name = `Nama barang maksimal ${MAX_ITEM_NAME} karakter.`;
  }

  if (!unitId) {
    fieldErrors.unitId = "Satuan wajib dipilih.";
  }

  if (!categoryId) {
    fieldErrors.categoryId = "Kategori wajib dipilih.";
  }

  if (minimumStock === null) {
    fieldErrors.minimumStock = "Stok minimum harus bilangan bulat 0 atau lebih.";
  }

  return { code, name, unitId, categoryId, minimumStock, fieldErrors };
}

export async function createItem(
  input: ItemInput,
): Promise<AdminActionResult> {
  const authError = await ensureAdmin();
  if (authError) return authError;

  const { code, name, unitId, categoryId, minimumStock, fieldErrors } =
    validateItemFields(input);
  const initialStock = parseNonNegativeInt(input?.initialStock ?? 0);

  if (initialStock === null) {
    fieldErrors.initialStock = "Stok awal harus bilangan bulat 0 atau lebih.";
  }

  if (Object.keys(fieldErrors).length > 0 || minimumStock === null || initialStock === null) {
    return { ok: false, message: "Periksa kembali data barang.", fieldErrors };
  }

  try {
    const prisma = getPrisma();

    const [category, unit] = await Promise.all([
      prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } }),
      prisma.unit.findUnique({ where: { id: unitId }, select: { id: true } }),
    ]);

    if (!category) {
      return {
        ok: false,
        message: "Kategori yang dipilih tidak ditemukan.",
        fieldErrors: { categoryId: "Kategori tidak ditemukan." },
      };
    }

    if (!unit) {
      return {
        ok: false,
        message: "Satuan yang dipilih tidak ditemukan.",
        fieldErrors: { unitId: "Satuan tidak ditemukan." },
      };
    }

    const existingCode = await prisma.item.findUnique({
      where: { code },
      select: { id: true },
    });

    if (existingCode) {
      return {
        ok: false,
        message: `Kode barang ${code} sudah digunakan.`,
        fieldErrors: { code: "Kode barang sudah dipakai." },
      };
    }

    await prisma.$transaction(async (tx) => {
      const item = await tx.item.create({
        data: {
          code,
          name,
          unitId,
          categoryId,
          minimumStock,
          stock: initialStock,
        },
        select: { id: true },
      });

      if (initialStock > 0) {
        await tx.stockMovement.create({
          data: {
            type: "IN",
            itemId: item.id,
            quantity: initialStock,
            date: isoToUtcDate(todayIso()),
            note: "Stok awal barang",
            stockBefore: 0,
            stockAfter: initialStock,
          },
        });
      }
    });

    revalidateAdminViews();
    return { ok: true, message: `Barang ${name} berhasil ditambahkan.` };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { ok: false, message: "Kode barang sudah digunakan." };
    }

    console.error("createItem gagal:", error);
    return { ok: false, message: "Barang gagal disimpan. Coba lagi." };
  }
}

export async function updateItem(
  input: ItemInput,
): Promise<AdminActionResult> {
  const authError = await ensureAdmin();
  if (authError) return authError;

  const id = cleanText(input?.id);
  if (!id) return { ok: false, message: "Data barang tidak valid." };

  const { code, name, unitId, categoryId, minimumStock, fieldErrors } =
    validateItemFields(input);

  if (Object.keys(fieldErrors).length > 0 || minimumStock === null) {
    return { ok: false, message: "Periksa kembali data barang.", fieldErrors };
  }

  try {
    const prisma = getPrisma();

    const existing = await prisma.item.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return { ok: false, message: "Barang tidak ditemukan." };
    }

    const [category, unit, duplicateCode] = await Promise.all([
      prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } }),
      prisma.unit.findUnique({ where: { id: unitId }, select: { id: true } }),
      prisma.item.findFirst({
        where: { code, id: { not: id } },
        select: { id: true },
      }),
    ]);

    if (!category) {
      return {
        ok: false,
        message: "Kategori yang dipilih tidak ditemukan.",
        fieldErrors: { categoryId: "Kategori tidak ditemukan." },
      };
    }

    if (!unit) {
      return {
        ok: false,
        message: "Satuan yang dipilih tidak ditemukan.",
        fieldErrors: { unitId: "Satuan tidak ditemukan." },
      };
    }

    if (duplicateCode) {
      return {
        ok: false,
        message: `Kode barang ${code} sudah digunakan.`,
        fieldErrors: { code: "Kode barang sudah dipakai." },
      };
    }

    await prisma.item.update({
      where: { id },
      data: { code, name, unitId, categoryId, minimumStock },
    });

    revalidateAdminViews();
    return { ok: true, message: `Barang ${name} berhasil diperbarui.` };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { ok: false, message: "Kode barang sudah digunakan." };
    }

    console.error("updateItem gagal:", error);
    return { ok: false, message: "Barang gagal diperbarui. Coba lagi." };
  }
}

export async function setItemActive(input: {
  id: string;
  active: boolean;
}): Promise<AdminActionResult> {
  const authError = await ensureAdmin();
  if (authError) return authError;

  const id = cleanText(input?.id);
  if (!id) return { ok: false, message: "Data barang tidak valid." };

  try {
    const prisma = getPrisma();
    const item = await prisma.item.update({
      where: { id },
      data: { active: Boolean(input?.active) },
      select: { name: true, active: true },
    });

    revalidateAdminViews();
    return {
      ok: true,
      message: `${item.name} ${item.active ? "diaktifkan kembali" : "dinonaktifkan"}.`,
    };
  } catch (error) {
    console.error("setItemActive gagal:", error);
    return { ok: false, message: "Status barang gagal diubah. Coba lagi." };
  }
}

export async function deleteItem(input: {
  id: string;
}): Promise<AdminActionResult> {
  const authError = await ensureAdmin();
  if (authError) return authError;

  const id = cleanText(input?.id);
  if (!id) return { ok: false, message: "Data barang tidak valid." };

  try {
    const prisma = getPrisma();
    const item = await prisma.item.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        _count: { select: { permintaanItems: true, movements: true } },
      },
    });

    if (!item) {
      return { ok: false, message: "Barang tidak ditemukan." };
    }

    if (item._count.permintaanItems > 0 || item._count.movements > 0) {
      return {
        ok: false,
        message: `Barang ${item.name} sudah memiliki riwayat permintaan atau stok. Nonaktifkan barang agar riwayat tetap utuh.`,
      };
    }

    await prisma.item.delete({ where: { id } });
    revalidateAdminViews();
    return { ok: true, message: `Barang ${item.name} berhasil dihapus.` };
  } catch (error) {
    console.error("deleteItem gagal:", error);
    return { ok: false, message: "Barang gagal dihapus. Coba lagi." };
  }
}

/* ========================= STOK MASUK / KELUAR ========================= */

type LockedItem = {
  id: string;
  name: string;
  unit: string;
  stock: number;
};

export async function createStockMovement(input: {
  itemId: string;
  type: StockMovementType;
  quantity: number | string;
  date: string;
  note?: string;
}): Promise<AdminActionResult> {
  const authError = await ensureAdmin();
  if (authError) return authError;

  const itemId = cleanText(input?.itemId);
  const type = input?.type;
  const quantity = parseNonNegativeInt(input?.quantity);
  const date = cleanText(input?.date);
  const note = cleanOptionalText(input?.note);

  if (!itemId) {
    return { ok: false, message: "Barang wajib dipilih.", fieldErrors: { itemId: "Pilih barang." } };
  }

  if (type !== "IN" && type !== "OUT") {
    return { ok: false, message: "Jenis transaksi stok tidak valid." };
  }

  if (quantity === null || quantity < 1) {
    return {
      ok: false,
      message: "Jumlah harus bilangan bulat minimal 1.",
      fieldErrors: { quantity: "Minimal 1." },
    };
  }

  if (!isValidIsoDate(date)) {
    return {
      ok: false,
      message: "Tanggal transaksi tidak valid.",
      fieldErrors: { date: "Tanggal tidak valid." },
    };
  }

  if (date > todayIso()) {
    return {
      ok: false,
      message: "Tanggal transaksi tidak boleh melebihi hari ini.",
      fieldErrors: { date: "Tidak boleh melebihi hari ini." },
    };
  }

  try {
    const prisma = getPrisma();
    const itemName = await prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<LockedItem[]>`
        SELECT i."id", i."name", u."name" AS "unit", i."stock"
        FROM "Item" i
        JOIN "Unit" u ON u."id" = i."unitId"
        WHERE i."id" = ${itemId}
        FOR UPDATE OF i
      `;
      const item = rows[0];

      if (!item) {
        throw new ActionError("Barang tidak ditemukan.");
      }

      const stockBefore = item.stock;
      const stockAfter =
        type === "IN" ? stockBefore + quantity : stockBefore - quantity;

      if (type === "OUT" && stockAfter < 0) {
        throw new ActionError(
          item.stock <= 0
            ? `Stok ${item.name} sedang habis.`
            : `Stok ${item.name} tidak mencukupi. Tersedia ${item.stock} ${item.unit}, diminta ${quantity} ${item.unit}.`,
        );
      }

      if (stockAfter > MAX_STOCK) {
        throw new ActionError("Jumlah stok melebihi batas yang didukung sistem.");
      }

      await tx.item.update({
        where: { id: item.id },
        data: { stock: stockAfter },
      });

      await tx.stockMovement.create({
        data: {
          type,
          itemId: item.id,
          quantity,
          date: isoToUtcDate(date),
          note: note ?? (type === "IN" ? "Barang masuk" : "Barang keluar"),
          stockBefore,
          stockAfter,
        },
      });

      return item.name;
    });

    revalidateAdminViews();
    return {
      ok: true,
      message: `${type === "IN" ? "Barang masuk" : "Barang keluar"} ${itemName} (${quantity}) berhasil dicatat.`,
    };
  } catch (error) {
    if (error instanceof ActionError) {
      return { ok: false, message: error.message };
    }

    console.error("createStockMovement gagal:", error);
    return { ok: false, message: "Transaksi stok gagal disimpan. Coba lagi." };
  }
}

// Menjaga tipe Prisma tetap tersedia untuk pemakaian lanjutan di modul ini.
export type InventoryTransaction = Prisma.TransactionClient;
