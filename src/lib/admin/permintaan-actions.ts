"use server";

import type { Prisma } from "@/generated/prisma/client";
import type {
  PermintaanItemStatus,
  PermintaanStatus,
} from "@/generated/prisma/enums";
import { requireWriterAction } from "@/lib/auth/action-guard";
import { actorFromSession, recordAudit } from "@/lib/admin/audit";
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

async function lockPermintaan(tx: Tx, permintaanId: string) {
  const rows = await tx.$queryRaw<Array<{ id: string }>>`
    SELECT "id"
    FROM "Permintaan"
    WHERE "id" = ${permintaanId}
    FOR UPDATE
  `;

  if (rows.length === 0) {
    throw new ActionError("Permintaan tidak ditemukan.");
  }
}

async function syncPermintaanStatus(
  tx: Tx,
  permintaanId: string,
  actor: string | null,
) {
  const current = await tx.permintaan.findUnique({
    where: { id: permintaanId },
    select: { status: true },
  });

  if (current?.status === "CANCELLED") {
    return;
  }

  const items = await tx.permintaanItem.findMany({
    where: { permintaanId },
    select: { status: true, jumlah: true, jumlahDisetujui: true },
  });

  const total = items.length;
  const pending = items.filter((item) => item.status === "PENDING").length;
  const rejected = items.filter((item) => item.status === "REJECTED").length;
  const fullyApproved = items.every(
    (item) => item.status === "APPROVED" && item.jumlahDisetujui >= item.jumlah,
  );

  let status: PermintaanStatus = "PARTIAL";

  if (pending === total) {
    status = "PENDING";
  } else if (pending === 0 && fullyApproved) {
    status = "APPROVED";
  } else if (pending === 0 && rejected === total) {
    status = "REJECTED";
  }

  await tx.permintaan.update({
    where: { id: permintaanId },
    data: {
      status,
      diputuskanAt: pending === 0 ? new Date() : null,
      diputuskanOleh: pending === 0 ? actor : null,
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
  actor: string,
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
      diputuskanOleh: actor,
    },
  });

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

export async function approvePermintaanItem(input: {
  permintaanId: string;
  permintaanItemId: string;
  jumlah: number;
  catatan?: string;
}): Promise<AdminActionResult> {
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

  const actor = auth.actor;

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
    const approved = await prisma.$transaction(async (tx) => {
      await lockPermintaan(tx, permintaanId);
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

      await approveItemInTx(tx, pItem, jumlah, catatan, actor);
      await syncPermintaanStatus(tx, permintaanId, actor);
      return {
        itemName: pItem.item.name,
        nomor: pItem.permintaan.nomor,
      };
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "permintaan.approve_item",
      entityType: "Permintaan",
      entityId: approved.nomor,
      description: `${actor} menyetujui ${approved.itemName} sebanyak ${jumlah} pada permintaan ${approved.nomor}.`,
      metadata: { permintaanId, permintaanItemId, jumlah },
    });

    revalidateAdminViews();

    return {
      ok: true,
      message: `Persetujuan ${approved.itemName} (${jumlah}) berhasil disimpan.`,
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
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;
  const actor = auth.actor;

  const permintaanId = typeof input?.permintaanId === "string" ? input.permintaanId.trim() : "";
  const permintaanItemId =
    typeof input?.permintaanItemId === "string" ? input.permintaanItemId.trim() : "";

  if (!permintaanId || !permintaanItemId) {
    return { ok: false, message: "Data permintaan tidak valid." };
  }

  const catatan = cleanNote(input?.catatan);

  try {
    const prisma = getPrisma();

    const rejected = await prisma.$transaction(async (tx) => {
      await lockPermintaan(tx, permintaanId);
      const pItem = await tx.permintaanItem.findUnique({
        where: { id: permintaanItemId },
        select: {
          id: true,
          permintaanId: true,
          status: true,
          permintaan: { select: { nomor: true } },
          item: { select: { name: true } },
        },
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
          diputuskanOleh: actor,
        },
      });

      await syncPermintaanStatus(tx, permintaanId, actor);

      return {
        itemName: pItem.item.name,
        nomor: pItem.permintaan.nomor,
      };
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "permintaan.reject_item",
      entityType: "Permintaan",
      entityId: rejected.nomor,
      description: `${actor} menolak ${rejected.itemName} pada permintaan ${rejected.nomor}.`,
      metadata: { permintaanId, permintaanItemId },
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
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;
  const actor = auth.actor;

  const permintaanId = typeof input?.permintaanId === "string" ? input.permintaanId.trim() : "";

  if (!permintaanId) {
    return { ok: false, message: "Data permintaan tidak valid." };
  }

  const catatan = cleanNote(input?.catatan);

  try {
    const prisma = getPrisma();

    const nomor = await prisma.$transaction(async (tx) => {
      await lockPermintaan(tx, permintaanId);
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
        await approveItemInTx(tx, pItem, pItem.jumlah, catatan, actor);
      }

      await tx.permintaan.update({
        where: { id: permintaan.id },
        data: { catatan: catatan ?? undefined },
      });

      await syncPermintaanStatus(tx, permintaan.id, actor);
      return permintaan.nomor;
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "permintaan.approve_all",
      entityType: "Permintaan",
      entityId: nomor,
      description: `${actor} menyetujui semua barang yang menunggu pada permintaan ${nomor}.`,
      metadata: { permintaanId },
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
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;
  const actor = auth.actor;

  const permintaanId = typeof input?.permintaanId === "string" ? input.permintaanId.trim() : "";

  if (!permintaanId) {
    return { ok: false, message: "Data permintaan tidak valid." };
  }

  const catatan = cleanNote(input?.catatan);

  try {
    const prisma = getPrisma();

    const nomor = await prisma.$transaction(async (tx) => {
      await lockPermintaan(tx, permintaanId);
      const existing = await tx.permintaan.findUnique({
        where: { id: permintaanId },
        select: { id: true, nomor: true },
      });

      if (!existing) {
        throw new ActionError("Permintaan tidak ditemukan.");
      }

      const updated = await tx.permintaanItem.updateMany({
        where: { permintaanId, status: "PENDING" },
        data: {
          status: "REJECTED",
          jumlahDisetujui: 0,
          catatan,
          diputuskanOleh: actor,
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

      await syncPermintaanStatus(tx, permintaanId, actor);
      return existing.nomor;
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "permintaan.reject_all",
      entityType: "Permintaan",
      entityId: nomor,
      description: `${actor} menolak semua barang yang menunggu pada permintaan ${nomor}.`,
      metadata: { permintaanId },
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

/** Membatalkan permintaan (void) oleh admin selama belum ada keputusan. */
export async function cancelPermintaanAdmin(input: {
  permintaanId: string;
}): Promise<AdminActionResult> {
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;
  const actor = auth.actor;

  const permintaanId =
    typeof input?.permintaanId === "string" ? input.permintaanId.trim() : "";

  if (!permintaanId) {
    return { ok: false, message: "Data permintaan tidak valid." };
  }

  try {
    const prisma = getPrisma();
    const nomor = await prisma.$transaction(async (tx) => {
      await lockPermintaan(tx, permintaanId);
      const existing = await tx.permintaan.findUnique({
        where: { id: permintaanId },
        select: { id: true, nomor: true, status: true },
      });

      if (!existing) {
        throw new ActionError("Permintaan tidak ditemukan.");
      }

      if (existing.status !== "PENDING") {
        throw new ActionError(
          "Hanya permintaan berstatus menunggu yang dapat dibatalkan oleh admin.",
        );
      }

      await tx.permintaanItem.updateMany({
        where: { permintaanId, status: "PENDING" },
        data: { status: "UNFULFILLED", jumlahDisetujui: 0 },
      });

      await tx.permintaan.update({
        where: { id: permintaanId },
        data: {
          status: "CANCELLED",
          diputuskanAt: new Date(),
          diputuskanOleh: actor,
          catatan: "Dibatalkan oleh admin",
        },
      });

      return existing.nomor;
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "permintaan.cancel_admin",
      entityType: "Permintaan",
      entityId: nomor,
      description: `${actor} membatalkan (void) permintaan ${nomor}.`,
      metadata: { permintaanId },
    });

    revalidateAdminViews();
    return { ok: true, message: `Permintaan ${nomor} berhasil dibatalkan.` };
  } catch (error) {
    if (error instanceof ActionError) {
      return { ok: false, message: error.message };
    }

    console.error("cancelPermintaanAdmin gagal:", error);
    return { ok: false, message: "Pembatalan gagal disimpan. Coba lagi." };
  }
}
