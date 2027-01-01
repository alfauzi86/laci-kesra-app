"use server";

import { requireWriterAction } from "@/lib/auth/action-guard";
import { actorFromSession, recordAudit } from "@/lib/admin/audit";
import { getPrisma } from "@/lib/prisma";
import { revalidateAdminViews } from "./revalidate";
import type { AdminActionResult } from "./types";

const MAX_UNIT_NAME = 30;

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

function validateUnitName(name: string): AdminActionResult | null {
  if (!name) {
    return {
      ok: false,
      message: "Nama satuan wajib diisi.",
      fieldErrors: { name: "Nama satuan wajib diisi." },
    };
  }

  if (name.length > MAX_UNIT_NAME) {
    return {
      ok: false,
      message: `Nama satuan maksimal ${MAX_UNIT_NAME} karakter.`,
      fieldErrors: { name: `Maksimal ${MAX_UNIT_NAME} karakter.` },
    };
  }

  return null;
}

export async function createUnit(input: {
  name: string;
}): Promise<AdminActionResult> {
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

  const name = cleanText(input?.name);
  const validationError = validateUnitName(name);
  if (validationError) return validationError;

  try {
    const prisma = getPrisma();
    const duplicate = await prisma.unit.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    });

    if (duplicate) {
      return {
        ok: false,
        message: "Satuan dengan nama tersebut sudah ada.",
        fieldErrors: { name: "Nama satuan sudah dipakai." },
      };
    }

    const created = await prisma.unit.create({
      data: { name },
      select: { id: true },
    });
    await recordAudit(actorFromSession(auth.session), {
      action: "satuan.create",
      entityType: "Unit",
      entityId: created.id,
      description: `${auth.actor} menambahkan satuan ${name}.`,
    });
    revalidateAdminViews();
    return { ok: true, message: `Satuan ${name} berhasil ditambahkan.` };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { ok: false, message: "Satuan dengan nama tersebut sudah ada." };
    }

    console.error("createUnit gagal:", error);
    return { ok: false, message: "Satuan gagal disimpan. Coba lagi." };
  }
}

export async function updateUnit(input: {
  id: string;
  name: string;
}): Promise<AdminActionResult> {
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

  const id = cleanText(input?.id);
  const name = cleanText(input?.name);

  if (!id) return { ok: false, message: "Data satuan tidak valid." };

  const validationError = validateUnitName(name);
  if (validationError) return validationError;

  try {
    const prisma = getPrisma();
    const existing = await prisma.unit.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return { ok: false, message: "Satuan tidak ditemukan." };
    }

    const duplicate = await prisma.unit.findFirst({
      where: {
        name: { equals: name, mode: "insensitive" },
        id: { not: id },
      },
      select: { id: true },
    });

    if (duplicate) {
      return {
        ok: false,
        message: "Satuan dengan nama tersebut sudah ada.",
        fieldErrors: { name: "Nama satuan sudah dipakai." },
      };
    }

    await prisma.unit.update({ where: { id }, data: { name } });
    await recordAudit(actorFromSession(auth.session), {
      action: "satuan.update",
      entityType: "Unit",
      entityId: id,
      description: `${auth.actor} memperbarui satuan ${name}.`,
    });
    revalidateAdminViews();
    return { ok: true, message: `Satuan ${name} berhasil diperbarui.` };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { ok: false, message: "Satuan dengan nama tersebut sudah ada." };
    }

    console.error("updateUnit gagal:", error);
    return { ok: false, message: "Satuan gagal diperbarui. Coba lagi." };
  }
}

export async function deleteUnit(input: {
  id: string;
}): Promise<AdminActionResult> {
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

  const id = cleanText(input?.id);
  if (!id) return { ok: false, message: "Data satuan tidak valid." };

  try {
    const prisma = getPrisma();
    const unit = await prisma.unit.findUnique({
      where: { id },
      select: { id: true, name: true, _count: { select: { items: true } } },
    });

    if (!unit) {
      return { ok: false, message: "Satuan tidak ditemukan." };
    }

    if (unit._count.items > 0) {
      return {
        ok: false,
        message: `Satuan ${unit.name} masih dipakai ${unit._count.items} barang. Pindahkan barang terlebih dahulu.`,
      };
    }

    await prisma.unit.delete({ where: { id } });
    await recordAudit(actorFromSession(auth.session), {
      action: "satuan.delete",
      entityType: "Unit",
      entityId: id,
      description: `${auth.actor} menghapus satuan ${unit.name}.`,
    });
    revalidateAdminViews();
    return { ok: true, message: `Satuan ${unit.name} berhasil dihapus.` };
  } catch (error) {
    console.error("deleteUnit gagal:", error);
    return { ok: false, message: "Satuan gagal dihapus. Coba lagi." };
  }
}
