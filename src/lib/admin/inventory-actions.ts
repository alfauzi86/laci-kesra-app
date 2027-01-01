"use server";

import type { Prisma } from "@/generated/prisma/client";
import type { StockMovementType } from "@/generated/prisma/enums";
import { requireWriterAction } from "@/lib/auth/action-guard";
import { actorFromSession, recordAudit } from "@/lib/admin/audit";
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
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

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

    const created = await prisma.category.create({
      data: { name, slug },
      select: { id: true },
    });
    await recordAudit(actorFromSession(auth.session), {
      action: "kategori.create",
      entityType: "Category",
      entityId: created.id,
      description: `${auth.actor} menambahkan kategori ${name}.`,
    });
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
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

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
    await recordAudit(actorFromSession(auth.session), {
      action: "kategori.update",
      entityType: "Category",
      entityId: id,
      description: `${auth.actor} memperbarui kategori menjadi ${name}.`,
    });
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
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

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
    await recordAudit(actorFromSession(auth.session), {
      action: "kategori.delete",
      entityType: "Category",
      entityId: id,
      description: `${auth.actor} menghapus kategori ${category.name}.`,
    });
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
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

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

    const createdItemId = await prisma.$transaction(async (tx) => {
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

      return item.id;
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "barang.create",
      entityType: "Item",
      entityId: createdItemId,
      description: `${auth.actor} menambahkan barang ${code} — ${name}${initialStock > 0 ? ` dengan stok awal ${initialStock}` : ""}.`,
      metadata: { code, initialStock, minimumStock },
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
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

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

    await recordAudit(actorFromSession(auth.session), {
      action: "barang.update",
      entityType: "Item",
      entityId: id,
      description: `${auth.actor} memperbarui barang ${code} — ${name}.`,
      metadata: { code, minimumStock },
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
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

  const id = cleanText(input?.id);
  if (!id) return { ok: false, message: "Data barang tidak valid." };

  try {
    const prisma = getPrisma();
    const item = await prisma.item.update({
      where: { id },
      data: { active: Boolean(input?.active) },
      select: { name: true, active: true },
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "barang.set_active",
      entityType: "Item",
      entityId: id,
      description: `${auth.actor} ${item.active ? "mengaktifkan kembali" : "menonaktifkan"} barang ${item.name}.`,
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
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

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
    await recordAudit(actorFromSession(auth.session), {
      action: "barang.delete",
      entityType: "Item",
      entityId: id,
      description: `${auth.actor} menghapus barang ${item.name}.`,
    });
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
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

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

    await recordAudit(actorFromSession(auth.session), {
      action: type === "IN" ? "stok.masuk" : "stok.keluar",
      entityType: "Item",
      entityId: itemId,
      description: `${auth.actor} mencatat ${type === "IN" ? "barang masuk" : "barang keluar"} ${itemName} sebanyak ${quantity}.`,
      metadata: { type, quantity, date, note },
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

/**
 * Penyesuaian stok (stock opname): menetapkan stok fisik terbaru dan
 * mencatat selisihnya sebagai transaksi ADJUSTMENT beserta alasannya.
 */
export async function adjustItemStock(input: {
  itemId: string;
  newStock: number | string;
  date: string;
  reason: string;
}): Promise<AdminActionResult> {
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

  const itemId = cleanText(input?.itemId);
  const newStock = parseNonNegativeInt(input?.newStock);
  const date = cleanText(input?.date);
  const reason = cleanOptionalText(input?.reason);

  if (!itemId) {
    return { ok: false, message: "Barang wajib dipilih.", fieldErrors: { itemId: "Pilih barang." } };
  }

  if (newStock === null) {
    return {
      ok: false,
      message: "Stok fisik harus bilangan bulat 0 atau lebih.",
      fieldErrors: { newStock: "Isi stok fisik 0 atau lebih." },
    };
  }

  if (!reason) {
    return {
      ok: false,
      message: "Alasan penyesuaian wajib diisi.",
      fieldErrors: { reason: "Alasan penyesuaian wajib diisi." },
    };
  }

  if (!isValidIsoDate(date)) {
    return {
      ok: false,
      message: "Tanggal penyesuaian tidak valid.",
      fieldErrors: { date: "Tanggal tidak valid." },
    };
  }

  if (date > todayIso()) {
    return {
      ok: false,
      message: "Tanggal penyesuaian tidak boleh melebihi hari ini.",
      fieldErrors: { date: "Tidak boleh melebihi hari ini." },
    };
  }

  try {
    const prisma = getPrisma();
    const result = await prisma.$transaction(async (tx) => {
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

      if (stockBefore === newStock) {
        throw new ActionError(
          `Stok ${item.name} sudah ${newStock} ${item.unit}; tidak ada penyesuaian yang dicatat.`,
        );
      }

      const difference = Math.abs(newStock - stockBefore);

      await tx.item.update({
        where: { id: item.id },
        data: { stock: newStock },
      });

      await tx.stockMovement.create({
        data: {
          type: "ADJUSTMENT",
          itemId: item.id,
          quantity: difference,
          date: isoToUtcDate(date),
          note: reason,
          reason,
          stockBefore,
          stockAfter: newStock,
        },
      });

      return { name: item.name, unit: item.unit, stockBefore };
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "stok.penyesuaian",
      entityType: "Item",
      entityId: itemId,
      description: `${auth.actor} menyesuaikan stok ${result.name} dari ${result.stockBefore} menjadi ${newStock} (${reason}).`,
      metadata: { stockBefore: result.stockBefore, stockAfter: newStock, reason, date },
    });

    revalidateAdminViews();
    return {
      ok: true,
      message: `Stok ${result.name} disesuaikan menjadi ${newStock} ${result.unit}.`,
    };
  } catch (error) {
    if (error instanceof ActionError) {
      return { ok: false, message: error.message };
    }

    console.error("adjustItemStock gagal:", error);
    return { ok: false, message: "Penyesuaian stok gagal disimpan. Coba lagi." };
  }
}

/* ====================== IMPOR & EKSPOR DATA MASTER ====================== */

export type ImportItemsResult =
  | {
      ok: true;
      message: string;
      created: number;
      updated: number;
      skipped: number;
      errors: string[];
    }
  | {
      ok: false;
      message: string;
      created?: number;
      updated?: number;
      skipped?: number;
      errors?: string[];
    };

const MAX_IMPORT_ROWS = 1000;
const MAX_IMPORT_FILE_BYTES = 4 * 1024 * 1024;

function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function parseCsvText(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === "," || char === ";" || char === "\t") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") {
        index += 1;
      }
      row.push(field);
      field = "";
      if (row.some((cell) => cell.trim() !== "")) {
        rows.push(row);
      }
      row = [];
    } else {
      field += char;
    }
  }

  row.push(field);
  if (row.some((cell) => cell.trim() !== "")) {
    rows.push(row);
  }

  return rows;
}

async function parseImportFile(
  file: File,
): Promise<Array<Record<string, string>>> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const name = file.name.toLowerCase();
  let matrix: string[][] = [];

  if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
    const ExcelJS = (await import("exceljs")).default;
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
    const sheet = workbook.worksheets[0];

    if (!sheet) {
      return [];
    }

    sheet.eachRow((row) => {
      const cells: string[] = [];
      const lastColumn = Math.max(row.cellCount, 6);

      for (let column = 1; column <= lastColumn; column += 1) {
        const value = row.getCell(column).value;
        if (value === null || value === undefined) {
          cells.push("");
        } else if (typeof value === "object" && "text" in value) {
          cells.push(String((value as { text?: unknown }).text ?? ""));
        } else if (typeof value === "object" && "result" in value) {
          cells.push(String((value as { result?: unknown }).result ?? ""));
        } else {
          cells.push(String(value));
        }
      }

      if (cells.some((cell) => cell.trim() !== "")) {
        matrix.push(cells);
      }
    });
  } else {
    matrix = parseCsvText(buffer.toString("utf8").replace(/^\uFEFF/, ""));
  }

  const [headerRow, ...dataRows] = matrix;

  if (!headerRow) {
    return [];
  }

  const headers = headerRow.map(normalizeHeader);
  const aliasMap: Record<string, string> = {
    kode: "code",
    kode_barang: "code",
    code: "code",
    nama: "name",
    nama_barang: "name",
    name: "name",
    kategori: "category",
    category: "category",
    satuan: "unit",
    unit: "unit",
    stok_minimum: "minimumStock",
    minimum: "minimumStock",
    minimum_stok: "minimumStock",
    min_stok: "minimumStock",
    stok_awal: "initialStock",
    stok: "initialStock",
    initial_stock: "initialStock",
  };

  return dataRows.map((cells) => {
    const record: Record<string, string> = {};
    headers.forEach((header, index) => {
      const key = aliasMap[header];
      if (key) {
        record[key] = (cells[index] ?? "").trim();
      }
    });
    return record;
  });
}

export async function importItemsFromFile(
  formData: FormData,
): Promise<ImportItemsResult> {
  const auth = await requireWriterAction();
  if (!auth.ok) {
    return { ok: false, message: auth.result.message ?? "Akses ditolak." };
  }

  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Pilih berkas CSV atau Excel yang berisi data barang." };
  }

  if (file.size > MAX_IMPORT_FILE_BYTES) {
    return { ok: false, message: "Ukuran berkas maksimal 4 MB." };
  }

  const lowerName = file.name.toLowerCase();
  if (
    !lowerName.endsWith(".csv") &&
    !lowerName.endsWith(".xlsx") &&
    !lowerName.endsWith(".xls")
  ) {
    return { ok: false, message: "Format berkas harus CSV atau Excel (.xlsx)." };
  }

  let records: Array<Record<string, string>> = [];

  try {
    records = await parseImportFile(file);
  } catch (error) {
    console.error("importItemsFromFile parse gagal:", error);
    return { ok: false, message: "Berkas tidak dapat dibaca. Periksa format berkas lalu coba lagi." };
  }

  if (records.length === 0) {
    return {
      ok: false,
      message:
        "Berkas kosong atau header tidak dikenali. Gunakan kolom: kode, nama, kategori, satuan, stok_minimum, stok_awal.",
    };
  }

  if (records.length > MAX_IMPORT_ROWS) {
    return { ok: false, message: `Maksimal ${MAX_IMPORT_ROWS} baris per impor.` };
  }

  const prisma = getPrisma();
  const errors: string[] = [];
  let created = 0;
  let updated = 0;
  let skipped = 0;

  // Muat data referensi sekali untuk mempercepat validasi.
  const [existingCategories, existingUnits, existingItems] = await Promise.all([
    prisma.category.findMany({ select: { id: true, name: true, slug: true } }),
    prisma.unit.findMany({ select: { id: true, name: true } }),
    prisma.item.findMany({ select: { id: true, code: true } }),
  ]);
  const categoryByName = new Map(
    existingCategories.map((category) => [category.name.toLowerCase(), category]),
  );
  const unitByName = new Map(
    existingUnits.map((unit) => [unit.name.toLowerCase(), unit]),
  );
  const itemByCode = new Map(existingItems.map((item) => [item.code, item]));

  for (let index = 0; index < records.length; index += 1) {
    const record = records[index];
    const lineNumber = index + 2;
    const code = (record.code ?? "").trim().toUpperCase();
    const name = (record.name ?? "").trim().replace(/\s+/g, " ");
    const categoryName = (record.category ?? "").trim().replace(/\s+/g, " ");
    const unitName = (record.unit ?? "").trim().replace(/\s+/g, " ");
    const minimumStockRaw = (record.minimumStock ?? "").trim();
    const initialStockRaw = (record.initialStock ?? "").trim();

    if (!code && !name) {
      skipped += 1;
      continue;
    }

    if (!code || !name || !categoryName || !unitName) {
      errors.push(`Baris ${lineNumber}: kode, nama, kategori, dan satuan wajib diisi.`);
      skipped += 1;
      continue;
    }

    if (code.length > MAX_ITEM_CODE || name.length > MAX_ITEM_NAME) {
      errors.push(`Baris ${lineNumber}: kode/nama melebihi batas panjang.`);
      skipped += 1;
      continue;
    }

    if (!/^[A-Z0-9][A-Z0-9._/-]*$/.test(code)) {
      errors.push(`Baris ${lineNumber}: format kode "${code}" tidak valid.`);
      skipped += 1;
      continue;
    }

    const minimumStock = parseNonNegativeInt(minimumStockRaw === "" ? 0 : minimumStockRaw);
    if (minimumStock === null) {
      errors.push(`Baris ${lineNumber}: stok minimum harus bilangan bulat 0 atau lebih.`);
      skipped += 1;
      continue;
    }

    const initialStock = parseNonNegativeInt(initialStockRaw === "" ? 0 : initialStockRaw);
    if (initialStock === null) {
      errors.push(`Baris ${lineNumber}: stok awal harus bilangan bulat 0 atau lebih.`);
      skipped += 1;
      continue;
    }

    try {
      let category = categoryByName.get(categoryName.toLowerCase());

      if (!category) {
        const baseSlug = slugify(categoryName) || `kategori-${Date.now()}`;
        let slug = baseSlug;
        let suffix = 2;

        while (await prisma.category.findUnique({ where: { slug }, select: { id: true } })) {
          slug = `${baseSlug}-${suffix}`;
          suffix += 1;
        }

        category = await prisma.category.create({
          data: { name: categoryName, slug },
          select: { id: true, name: true, slug: true },
        });
        categoryByName.set(category.name.toLowerCase(), category);
      }

      let unit = unitByName.get(unitName.toLowerCase());

      if (!unit) {
        unit = await prisma.unit.create({
          data: { name: unitName },
          select: { id: true, name: true },
        });
        unitByName.set(unit.name.toLowerCase(), unit);
      }

      const existing = itemByCode.get(code);

      if (existing) {
        await prisma.item.update({
          where: { id: existing.id },
          data: {
            name,
            categoryId: category.id,
            unitId: unit.id,
            minimumStock,
          },
        });
        updated += 1;
      } else {
        const itemId = await prisma.$transaction(async (tx) => {
          const item = await tx.item.create({
            data: {
              code,
              name,
              categoryId: category.id,
              unitId: unit.id,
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
                note: "Stok awal barang (impor)",
                stockBefore: 0,
                stockAfter: initialStock,
              },
            });
          }

          return item.id;
        });

        itemByCode.set(code, { id: itemId, code });
        created += 1;
      }
    } catch (error) {
      console.error(`Impor baris ${lineNumber} gagal:`, error);
      errors.push(`Baris ${lineNumber}: gagal menyimpan data ${code}.`);
      skipped += 1;
    }
  }

  if (created === 0 && updated === 0) {
    return {
      ok: false,
      message: "Tidak ada barang yang berhasil diimpor. Periksa daftar kesalahan.",
      created,
      updated,
      skipped,
      errors,
    };
  }

  await recordAudit(actorFromSession(auth.session), {
    action: "barang.import",
    entityType: "Item",
    description: `${auth.actor} mengimpor data barang: ${created} baru, ${updated} diperbarui, ${skipped} dilewati.`,
    metadata: { created, updated, skipped, errors: errors.slice(0, 20) },
  });

  revalidateAdminViews();

  return {
    ok: true,
    message: `Impor selesai: ${created} barang baru, ${updated} diperbarui${skipped > 0 ? `, ${skipped} dilewati` : ""}.`,
    created,
    updated,
    skipped,
    errors,
  };
}

// Menjaga tipe Prisma tetap tersedia untuk pemakaian lanjutan di modul ini.
export type InventoryTransaction = Prisma.TransactionClient;
