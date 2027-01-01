"use server";

import type { Prisma } from "@/generated/prisma/client";
import type {
  PermintaanItemStatus,
  PermintaanStatus,
} from "@/generated/prisma/enums";
import { getAdminSession } from "@/lib/auth/session";
import { getPrisma } from "@/lib/prisma";
import { isoToUtcDate, todayIso } from "@/lib/permintaan/date";
import { revalidateAdminViews } from "./revalidate";
import type { AdminActionResult } from "./types";

const MAX_CATATAN_LENGTH = 500;

class ActionError extends Error {}

type Tx = Prisma.TransactionClient;

type LockedItem = {
  id: string;
  name: string;
  unit: string;
  stock: number;
};

type ItemWithPermintaan = {
  id: string;
  permintaanId: string;
  itemId: string;
  jumlah: number;
  status: PermintaanItemStatus;
  permintaan: { id: string; nomor: string };
};

function cleanNote(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, MAX_CATATAN_LENGTH) : null;
}

async function syncPermintaanStatus(tx: Tx, permintaanId: string) {
  const items = await tx.permintaanItem.findMany({
    where: {
      permintaanId,
      status: { not: "UNFULFILLED" },
    },
    select: { status: true },
  });

  const total = items.length;
  const pending = items.filter((item) => item.status === "PENDING").length;
  const approved = items.filter((item) => item.status === "APPROVED").length;
  const rejected = items.filter((item) => item.status === "REJECTED").length;

  let status: PermintaanStatus = "PARTIAL";

  if (pending === total) {
    status = "PENDING";
  } else if (pending === 0 && approved === total) {
    status = "APPROVED";
  } else if (pending === 0 && rejected === total) {
    status = "REJECTED";
  }

  await tx.permintaan.update({
    where: { id: permintaanId },
    data: {
      status,
      diputuskanAt: pending === 0 ? new Date() : null,
    },
  });
}

async function lockItem(tx: Tx, itemId: string): Promise<LockedItem> {
  const rows = await tx.$queryRaw<LockedItem[]>`
    SELECT i."id", i."name", u."name" AS "unit", i."stock"
    FROM "Item" i
    JOIN "Unit" u ON u."id" = i."unitId"
    WHERE i."id" = ${itemId}
    FOR UPDATE OF i
  `;

  const item = rows[0];

  if (!item) {
    throw new ActionError("Barang pada permintaan ini tidak ditemukan.");
  }

  return item;
}

async function approveItemInTx(
  tx: Tx,
  permintaanItem: ItemWithPermintaan,
  jumlah: number,
  catatan: string | null,
) {
  if (permintaanItem.status !== "PENDING") {
    throw new ActionError(
      "Barang ini sudah diputuskan sebelumnya. Muat ulang halaman.",
    );
  }

  if (!Number.isInteger(jumlah) || jumlah < 1 || jumlah > permintaanItem.jumlah) {
    throw new ActionError(
      `Jumlah disetujui harus antara 1 dan ${permintaanItem.jumlah}.`,
    );
  }

  const item = await lockItem(tx, permintaanItem.itemId);

  if (item.stock < jumlah) {
    throw new ActionError(
      item.stock <= 0
        ? `Stok ${item.name} sedang habis.`
        : `Stok ${item.name} tidak mencukupi. Tersedia ${item.stock} ${item.unit}, diminta ${jumlah} ${item.unit}.`,
    );
  }

  const stockBefore = item.stock;
  const stockAfter = stockBefore - jumlah;

  await tx.item.update({
    where: { id: item.id },
    data: { stock: stockAfter },
  });

  await tx.permintaanItem.update({
    where: { id: permintaanItem.id },
    data: {
      status: "APPROVED",
      jumlahDisetujui: jumlah,
      catatan,
    },
  });

  if (jumlah < permintaanItem.jumlah) {
    await tx.permintaanItem.create({
      data: {
        permintaanId: permintaanItem.permintaanId,
        itemId: permintaanItem.itemId,
        jumlah: permintaanItem.jumlah - jumlah,
        status: "UNFULFILLED",
        catatan: catatan ?? "Sisa jumlah tidak disetujui.",
      },
    });
  }

  await tx.stockMovement.create({
    data: {
      type: "OUT",
      itemId: item.id,
      quantity: jumlah,
      date: isoToUtcDate(todayIso()),
      note: `Permintaan ${permintaanItem.permintaan.nomor}`,
      stockBefore,
      stockAfter,
      permintaanItemId: permintaanItem.id,
    },
  });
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

export async function approvePermintaanItem(input: {
  permintaanId: string;
  permintaanItemId: string;
  jumlah: number;
  catatan?: string;
}): Promise<AdminActionResult> {
  const authError = await ensureAdmin();

  if (authError) {
    return authError;
  }

  const permintaanId = typeof input?.permintaanId === "string" ? input.permintaanId.trim() : "";
  const permintaanItemId =
    typeof input?.permintaanItemId === "string" ? input.permintaanItemId.trim() : "";
  const jumlah = Number(input?.jumlah);

  if (!permintaanId || !permintaanItemId) {
    return { ok: false, message: "Data permintaan tidak valid." };
  }

  if (!Number.isInteger(jumlah) || jumlah < 1) {
    return { ok: false, message: "Jumlah yang disetujui minimal 1." };
  }

  const catatan = cleanNote(input?.catatan);

  try {
    const prisma = getPrisma();
    const approvedName = await prisma.$transaction(async (tx) => {
      const pItem = await tx.permintaanItem.findUnique({
        where: { id: permintaanItemId },
        select: {
          id: true,
          permintaanId: true,
          itemId: true,
          jumlah: true,
          status: true,
          permintaan: { select: { id: true, nomor: true } },
          item: { select: { name: true } },
        },
      });

      if (!pItem || pItem.permintaanId !== permintaanId) {
        throw new ActionError(
          "Data barang permintaan tidak ditemukan. Muat ulang halaman.",
        );
      }

      await approveItemInTx(tx, pItem, jumlah, catatan);
      await syncPermintaanStatus(tx, permintaanId);
      return pItem.item.name;
    });

    revalidateAdminViews();

    return {
      ok: true,
      message: `Persetujuan ${approvedName} (${jumlah}) berhasil disimpan.`,
    };
  } catch (error) {
    if (error instanceof ActionError) {
      return { ok: false, message: error.message };
    }

    console.error("approvePermintaanItem gagal:", error);
    return {
      ok: false,
      message: "Keputusan gagal disimpan karena kendala pada server. Coba lagi.",
    };
  }
}

export async function rejectPermintaanItem(input: {
  permintaanId: string;
  permintaanItemId: string;
  catatan?: string;
}): Promise<AdminActionResult> {
  const authError = await ensureAdmin();

  if (authError) {
    return authError;
  }

  const permintaanId = typeof input?.permintaanId === "string" ? input.permintaanId.trim() : "";
  const permintaanItemId =
    typeof input?.permintaanItemId === "string" ? input.permintaanItemId.trim() : "";

  if (!permintaanId || !permintaanItemId) {
    return { ok: false, message: "Data permintaan tidak valid." };
  }

  const catatan = cleanNote(input?.catatan);

  try {
    const prisma = getPrisma();

    await prisma.$transaction(async (tx) => {
      const pItem = await tx.permintaanItem.findUnique({
        where: { id: permintaanItemId },
        select: { id: true, permintaanId: true, status: true },
      });

      if (!pItem || pItem.permintaanId !== permintaanId) {
        throw new ActionError(
          "Data barang permintaan tidak ditemukan. Muat ulang halaman.",
        );
      }

      if (pItem.status !== "PENDING") {
        throw new ActionError(
          "Barang ini sudah diputuskan sebelumnya. Muat ulang halaman.",
        );
      }

      await tx.permintaanItem.update({
        where: { id: pItem.id },
        data: {
          status: "REJECTED",
          jumlahDisetujui: 0,
          catatan,
        },
      });

      await syncPermintaanStatus(tx, permintaanId);
    });

    revalidateAdminViews();
    return { ok: true, message: "Barang permintaan ditolak." };
  } catch (error) {
    if (error instanceof ActionError) {
      return { ok: false, message: error.message };
    }

    console.error("rejectPermintaanItem gagal:", error);
    return { ok: false, message: "Keputusan gagal disimpan. Coba lagi." };
  }
}

export async function approveAllPermintaanItems(input: {
  permintaanId: string;
  catatan?: string;
}): Promise<AdminActionResult> {
  const authError = await ensureAdmin();

  if (authError) {
    return authError;
  }

  const permintaanId = typeof input?.permintaanId === "string" ? input.permintaanId.trim() : "";

  if (!permintaanId) {
    return { ok: false, message: "Data permintaan tidak valid." };
  }

  const catatan = cleanNote(input?.catatan);

  try {
    const prisma = getPrisma();

    await prisma.$transaction(async (tx) => {
      const permintaan = await tx.permintaan.findUnique({
        where: { id: permintaanId },
        select: {
          id: true,
          nomor: true,
          items: {
            where: { status: "PENDING" },
            orderBy: { itemId: "asc" },
            select: {
              id: true,
              permintaanId: true,
              itemId: true,
              jumlah: true,
              status: true,
              permintaan: { select: { id: true, nomor: true } },
            },
          },
        },
      });

      if (!permintaan) {
        throw new ActionError("Permintaan tidak ditemukan.");
      }

      if (permintaan.items.length === 0) {
        throw new ActionError("Tidak ada barang yang masih menunggu keputusan.");
      }

      for (const pItem of permintaan.items) {
        await approveItemInTx(tx, pItem, pItem.jumlah, catatan);
      }

      await tx.permintaan.update({
        where: { id: permintaan.id },
        data: { catatan: catatan ?? undefined },
      });

      await syncPermintaanStatus(tx, permintaan.id);
    });

    revalidateAdminViews();
    return { ok: true, message: "Semua barang yang menunggu telah disetujui." };
  } catch (error) {
    if (error instanceof ActionError) {
      return { ok: false, message: error.message };
    }

    console.error("approveAllPermintaanItems gagal:", error);
    return {
      ok: false,
      message: "Persetujuan gagal disimpan karena kendala pada server. Coba lagi.",
    };
  }
}

export async function rejectAllPermintaanItems(input: {
  permintaanId: string;
  catatan?: string;
}): Promise<AdminActionResult> {
  const authError = await ensureAdmin();

  if (authError) {
    return authError;
  }

  const permintaanId = typeof input?.permintaanId === "string" ? input.permintaanId.trim() : "";

  if (!permintaanId) {
    return { ok: false, message: "Data permintaan tidak valid." };
  }

  const catatan = cleanNote(input?.catatan);

  try {
    const prisma = getPrisma();

    await prisma.$transaction(async (tx) => {
      const updated = await tx.permintaanItem.updateMany({
        where: { permintaanId, status: "PENDING" },
        data: {
          status: "REJECTED",
          jumlahDisetujui: 0,
          catatan,
        },
      });

      if (updated.count === 0) {
        throw new ActionError("Tidak ada barang yang masih menunggu keputusan.");
      }

      if (catatan) {
        await tx.permintaan.update({
          where: { id: permintaanId },
          data: { catatan },
        });
      }

      await syncPermintaanStatus(tx, permintaanId);
    });

    revalidateAdminViews();
    return { ok: true, message: "Semua barang yang menunggu telah ditolak." };
  } catch (error) {
    if (error instanceof ActionError) {
      return { ok: false, message: error.message };
    }

    console.error("rejectAllPermintaanItems gagal:", error);
    return { ok: false, message: "Keputusan gagal disimpan. Coba lagi." };
  }
}
