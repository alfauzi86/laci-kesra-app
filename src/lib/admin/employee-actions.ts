"use server";

import { requireWriterAction } from "@/lib/auth/action-guard";
import { actorFromSession, recordAudit } from "@/lib/admin/audit";
import { getPrisma } from "@/lib/prisma";
import { revalidateAdminViews } from "./revalidate";
import type { AdminActionResult } from "./types";

const MAX_EMPLOYEE_NAME = 100;

class ActionError extends Error {}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function cleanName(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function validateName(name: string): AdminActionResult | null {
  if (!name) {
    return {
      ok: false,
      message: "Nama pegawai wajib diisi.",
      fieldErrors: { name: "Nama pegawai wajib diisi." },
    };
  }

  if (name.length > MAX_EMPLOYEE_NAME) {
    return {
      ok: false,
      message: `Nama pegawai maksimal ${MAX_EMPLOYEE_NAME} karakter.`,
      fieldErrors: { name: `Maksimal ${MAX_EMPLOYEE_NAME} karakter.` },
    };
  }

  return null;
}

export async function createEmployee(input: {
  name: string;
}): Promise<AdminActionResult> {
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

  const name = cleanName(input?.name);
  const invalid = validateName(name);
  if (invalid) return invalid;

  try {
    const prisma = getPrisma();
    const duplicate = await prisma.employee.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    });

    if (duplicate) {
      return {
        ok: false,
        message: "Pegawai dengan nama tersebut sudah ada.",
        fieldErrors: { name: "Nama pegawai sudah terdaftar." },
      };
    }

    const created = await prisma.employee.create({
      data: { name },
      select: { id: true },
    });
    await recordAudit(actorFromSession(auth.session), {
      action: "pegawai.create",
      entityType: "Employee",
      entityId: created.id,
      description: `${auth.actor} menambahkan pegawai ${name}.`,
    });
    revalidateAdminViews();
    return { ok: true, message: `Pegawai ${name} berhasil ditambahkan.` };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { ok: false, message: "Nama pegawai sudah terdaftar." };
    }

    console.error("createEmployee gagal:", error);
    return { ok: false, message: "Pegawai gagal disimpan. Coba lagi." };
  }
}

export async function updateEmployee(input: {
  id: string;
  name: string;
}): Promise<AdminActionResult> {
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

  const id = typeof input?.id === "string" ? input.id.trim() : "";
  const name = cleanName(input?.name);

  if (!id) return { ok: false, message: "Data pegawai tidak valid." };

  const invalid = validateName(name);
  if (invalid) return invalid;

  try {
    const prisma = getPrisma();
    const existing = await prisma.employee.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return { ok: false, message: "Pegawai tidak ditemukan." };
    }

    const duplicate = await prisma.employee.findFirst({
      where: {
        name: { equals: name, mode: "insensitive" },
        id: { not: id },
      },
      select: { id: true },
    });

    if (duplicate) {
      return {
        ok: false,
        message: "Pegawai dengan nama tersebut sudah ada.",
        fieldErrors: { name: "Nama pegawai sudah terdaftar." },
      };
    }

    await prisma.employee.update({ where: { id }, data: { name } });
    await recordAudit(actorFromSession(auth.session), {
      action: "pegawai.update",
      entityType: "Employee",
      entityId: id,
      description: `${auth.actor} memperbarui data pegawai menjadi ${name}.`,
    });
    revalidateAdminViews();
    return { ok: true, message: `Data pegawai ${name} berhasil diperbarui.` };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { ok: false, message: "Nama pegawai sudah terdaftar." };
    }

    console.error("updateEmployee gagal:", error);
    return { ok: false, message: "Data pegawai gagal diperbarui. Coba lagi." };
  }
}

export async function setEmployeeActive(input: {
  id: string;
  active: boolean;
}): Promise<AdminActionResult> {
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

  const id = typeof input?.id === "string" ? input.id.trim() : "";
  if (!id) return { ok: false, message: "Data pegawai tidak valid." };

  try {
    const employee = await getPrisma().employee.update({
      where: { id },
      data: { active: Boolean(input?.active) },
      select: { name: true, active: true },
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "pegawai.set_active",
      entityType: "Employee",
      entityId: id,
      description: `${auth.actor} ${employee.active ? "mengaktifkan" : "menonaktifkan"} pegawai ${employee.name}.`,
    });
    revalidateAdminViews();
    return {
      ok: true,
      message: `${employee.name} ${employee.active ? "diaktifkan kembali" : "dinonaktifkan"}.`,
    };
  } catch (error) {
    console.error("setEmployeeActive gagal:", error);
    return { ok: false, message: "Status pegawai gagal diubah. Coba lagi." };
  }
}

export async function deleteEmployee(input: {
  id: string;
}): Promise<AdminActionResult> {
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

  const id = typeof input?.id === "string" ? input.id.trim() : "";
  if (!id) return { ok: false, message: "Data pegawai tidak valid." };

  try {
    const prisma = getPrisma();

    const deletedName = await prisma.$transaction(async (tx) => {
      const employee = await tx.employee.findUnique({
        where: { id },
        select: { id: true, name: true },
      });

      if (!employee) {
        throw new ActionError("Pegawai tidak ditemukan.");
      }

      // Permintaan menyimpan nama pegawai sebagai snapshot. Nama pada
      // permintaan lama sengaja tidak diubah saat data pegawai dihapus.
      await tx.employee.delete({ where: { id } });
      return employee.name;
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "pegawai.delete",
      entityType: "Employee",
      entityId: id,
      description: `${auth.actor} menghapus pegawai ${deletedName}.`,
    });

    revalidateAdminViews();
    return { ok: true, message: "Pegawai berhasil dihapus." };
  } catch (error) {
    if (error instanceof ActionError) {
      return { ok: false, message: error.message };
    }

    console.error("deleteEmployee gagal:", error);
    return { ok: false, message: "Pegawai gagal dihapus. Coba lagi." };
  }
}
