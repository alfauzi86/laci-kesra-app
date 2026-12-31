"use server";

import { getAdminSession } from "@/lib/auth/session";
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
  const authError = await ensureAdmin();
  if (authError) return authError;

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

    await prisma.employee.create({ data: { name } });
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
  const authError = await ensureAdmin();
  if (authError) return authError;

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
  const authError = await ensureAdmin();
  if (authError) return authError;

  const id = typeof input?.id === "string" ? input.id.trim() : "";
  if (!id) return { ok: false, message: "Data pegawai tidak valid." };

  try {
    const employee = await getPrisma().employee.update({
      where: { id },
      data: { active: Boolean(input?.active) },
      select: { name: true, active: true },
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
  const authError = await ensureAdmin();
  if (authError) return authError;

  const id = typeof input?.id === "string" ? input.id.trim() : "";
  if (!id) return { ok: false, message: "Data pegawai tidak valid." };

  try {
    const prisma = getPrisma();

    await prisma.$transaction(async (tx) => {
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
