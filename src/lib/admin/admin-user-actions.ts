"use server";

import { requireSuperAdminAction } from "@/lib/auth/action-guard";
import { actorFromSession, recordAudit } from "@/lib/admin/audit";
import { hashPassword } from "@/lib/auth/password";
import { ADMIN_ROLE_LABEL, isAdminRole, type AdminRoleValue } from "@/lib/auth/roles";
import { getPrisma } from "@/lib/prisma";
import { revalidateAdminViews } from "./revalidate";
import type { AdminActionResult } from "./types";

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,30}$/;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;
const MAX_NAME = 80;

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function validatePassword(password: string): string | null {
  if (password.length < MIN_PASSWORD) {
    return `Kata sandi minimal ${MIN_PASSWORD} karakter.`;
  }
  if (password.length > MAX_PASSWORD) {
    return `Kata sandi maksimal ${MAX_PASSWORD} karakter.`;
  }
  return null;
}

export async function createAdminUser(input: {
  username: string;
  name: string;
  password: string;
  role: AdminRoleValue;
}): Promise<AdminActionResult> {
  const auth = await requireSuperAdminAction();
  if (!auth.ok) return auth.result;

  const username = clean(input?.username).toLowerCase();
  const name = clean(input?.name);
  const password = typeof input?.password === "string" ? input.password : "";
  const role = input?.role;
  const fieldErrors: Record<string, string> = {};

  if (!USERNAME_PATTERN.test(username)) {
    fieldErrors.username =
      "Username 3-30 karakter, hanya huruf, angka, titik, garis bawah, atau tanda hubung.";
  }

  if (!name) {
    fieldErrors.name = "Nama lengkap wajib diisi.";
  } else if (name.length > MAX_NAME) {
    fieldErrors.name = `Nama maksimal ${MAX_NAME} karakter.`;
  }

  const passwordError = validatePassword(password);
  if (passwordError) {
    fieldErrors.password = passwordError;
  }

  if (!isAdminRole(role)) {
    fieldErrors.role = "Peran tidak valid.";
  }

  if (Object.keys(fieldErrors).length > 0 || !isAdminRole(role)) {
    return {
      ok: false,
      message: "Periksa kembali data akun admin.",
      fieldErrors,
    };
  }

  try {
    const prisma = getPrisma();
    const existing = await prisma.adminUser.findFirst({
      where: { username: { equals: username, mode: "insensitive" } },
      select: { id: true },
    });

    if (existing) {
      return {
        ok: false,
        message: "Username tersebut sudah digunakan.",
        fieldErrors: { username: "Username sudah dipakai." },
      };
    }

    const created = await prisma.adminUser.create({
      data: {
        username,
        name,
        passwordHash: hashPassword(password),
        role,
      },
      select: { id: true },
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "admin_user.create",
      entityType: "AdminUser",
      entityId: created.id,
      description: `${auth.actor} menambahkan akun admin ${username} (${ADMIN_ROLE_LABEL[role]}).`,
      metadata: { username, role },
    });

    revalidateAdminViews();
    return { ok: true, message: `Akun admin ${username} berhasil dibuat.` };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        ok: false,
        message: "Username tersebut sudah digunakan.",
        fieldErrors: { username: "Username sudah dipakai." },
      };
    }

    console.error("createAdminUser gagal:", error);
    return { ok: false, message: "Akun admin gagal dibuat. Coba lagi." };
  }
}

export async function updateAdminUser(input: {
  id: string;
  name: string;
  role: AdminRoleValue;
}): Promise<AdminActionResult> {
  const auth = await requireSuperAdminAction();
  if (!auth.ok) return auth.result;

  const id = clean(input?.id);
  const name = clean(input?.name);
  const role = input?.role;
  const fieldErrors: Record<string, string> = {};

  if (!id) return { ok: false, message: "Data akun admin tidak valid." };

  if (!name) {
    fieldErrors.name = "Nama lengkap wajib diisi.";
  } else if (name.length > MAX_NAME) {
    fieldErrors.name = `Nama maksimal ${MAX_NAME} karakter.`;
  }

  if (!isAdminRole(role)) {
    fieldErrors.role = "Peran tidak valid.";
  }

  if (Object.keys(fieldErrors).length > 0 || !isAdminRole(role)) {
    return { ok: false, message: "Periksa kembali data akun admin.", fieldErrors };
  }

  if (id === auth.session.userId && role !== "SUPER_ADMIN") {
    return {
      ok: false,
      message: "Anda tidak dapat menurunkan peran akun Anda sendiri.",
    };
  }

  try {
    const prisma = getPrisma();
    const username = await prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        Array<{ id: string; username: string; role: string; active: boolean }>
      >`
        SELECT "id", "username", "role", "active"
        FROM "AdminUser"
        WHERE "id" = ${id}
        FOR UPDATE
      `;
      const user = rows[0];

      if (!user) {
        throw new Error("NOT_FOUND");
      }

      if (user.role === "SUPER_ADMIN" && user.active && role !== "SUPER_ADMIN") {
        await tx.$queryRaw`
          SELECT "id"
          FROM "AdminUser"
          WHERE "role" = 'SUPER_ADMIN' AND "active" = true
          ORDER BY "id"
          FOR UPDATE
        `;
        const remaining = await tx.adminUser.count({
          where: { role: "SUPER_ADMIN", active: true, id: { not: id } },
        });
        if (remaining === 0) {
          throw new Error("LAST_SUPER_ADMIN");
        }
      }

      await tx.adminUser.update({ where: { id }, data: { name, role } });
      return user.username;
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "admin_user.update",
      entityType: "AdminUser",
      entityId: id,
      description: `${auth.actor} memperbarui akun ${username} menjadi ${name} (${ADMIN_ROLE_LABEL[role]}).`,
      metadata: { username, role },
    });

    revalidateAdminViews();
    return { ok: true, message: `Akun ${username} berhasil diperbarui.` };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "NOT_FOUND") {
        return { ok: false, message: "Akun admin tidak ditemukan." };
      }
      if (error.message === "LAST_SUPER_ADMIN") {
        return {
          ok: false,
          message: "Tidak dapat menurunkan peran Super Admin aktif terakhir.",
        };
      }
    }
    console.error("updateAdminUser gagal:", error);
    return { ok: false, message: "Akun admin gagal diperbarui. Coba lagi." };
  }
}

export async function setAdminUserActive(input: {
  id: string;
  active: boolean;
}): Promise<AdminActionResult> {
  const auth = await requireSuperAdminAction();
  if (!auth.ok) return auth.result;

  const id = clean(input?.id);
  const active = input?.active;

  if (!id || typeof active !== "boolean") {
    return { ok: false, message: "Data status akun admin tidak valid." };
  }

  if (id === auth.session.userId && !active) {
    return { ok: false, message: "Anda tidak dapat menonaktifkan akun Anda sendiri." };
  }

  try {
    const prisma = getPrisma();
    const username = await prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        Array<{ id: string; username: string; role: string; active: boolean }>
      >`
        SELECT "id", "username", "role", "active"
        FROM "AdminUser"
        WHERE "id" = ${id}
        FOR UPDATE
      `;
      const user = rows[0];

      if (!user) {
        throw new Error("NOT_FOUND");
      }

      if (!active && user.role === "SUPER_ADMIN" && user.active) {
        await tx.$queryRaw`
          SELECT "id"
          FROM "AdminUser"
          WHERE "role" = 'SUPER_ADMIN' AND "active" = true
          ORDER BY "id"
          FOR UPDATE
        `;
        const remaining = await tx.adminUser.count({
          where: { role: "SUPER_ADMIN", active: true, id: { not: id } },
        });
        if (remaining === 0) {
          throw new Error("LAST_SUPER_ADMIN");
        }
      }

      await tx.adminUser.update({ where: { id }, data: { active } });
      return user.username;
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "admin_user.set_active",
      entityType: "AdminUser",
      entityId: id,
      description: `${auth.actor} ${active ? "mengaktifkan" : "menonaktifkan"} akun admin ${username}.`,
    });

    revalidateAdminViews();
    return {
      ok: true,
      message: `Akun ${username} ${active ? "diaktifkan" : "dinonaktifkan"}.`,
    };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "NOT_FOUND") {
        return { ok: false, message: "Akun admin tidak ditemukan." };
      }
      if (error.message === "LAST_SUPER_ADMIN") {
        return {
          ok: false,
          message: "Tidak dapat menonaktifkan Super Admin aktif terakhir.",
        };
      }
    }
    console.error("setAdminUserActive gagal:", error);
    return { ok: false, message: "Status akun gagal diubah. Coba lagi." };
  }
}

export async function resetAdminUserPassword(input: {
  id: string;
  password: string;
}): Promise<AdminActionResult> {
  const auth = await requireSuperAdminAction();
  if (!auth.ok) return auth.result;

  const id = clean(input?.id);
  const password = typeof input?.password === "string" ? input.password : "";

  if (!id) return { ok: false, message: "Data akun admin tidak valid." };

  const passwordError = validatePassword(password);
  if (passwordError) {
    return {
      ok: false,
      message: passwordError,
      fieldErrors: { password: passwordError },
    };
  }

  try {
    const prisma = getPrisma();
    const user = await prisma.adminUser.findUnique({
      where: { id },
      select: { id: true, username: true },
    });

    if (!user) {
      return { ok: false, message: "Akun admin tidak ditemukan." };
    }

    await prisma.adminUser.update({
      where: { id },
      data: { passwordHash: hashPassword(password) },
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "admin_user.reset_password",
      entityType: "AdminUser",
      entityId: id,
      description: `${auth.actor} mengatur ulang kata sandi akun ${user.username}.`,
    });

    revalidateAdminViews();
    return { ok: true, message: `Kata sandi ${user.username} berhasil diatur ulang.` };
  } catch (error) {
    console.error("resetAdminUserPassword gagal:", error);
    return { ok: false, message: "Kata sandi gagal diatur ulang. Coba lagi." };
  }
}

export async function deleteAdminUser(input: {
  id: string;
}): Promise<AdminActionResult> {
  const auth = await requireSuperAdminAction();
  if (!auth.ok) return auth.result;

  const id = clean(input?.id);
  if (!id) return { ok: false, message: "Data akun admin tidak valid." };

  if (id === auth.session.userId) {
    return { ok: false, message: "Anda tidak dapat menghapus akun Anda sendiri." };
  }

  try {
    const prisma = getPrisma();
    const user = await prisma.adminUser.findUnique({
      where: { id },
      select: { id: true, username: true, role: true },
    });

    if (!user) {
      return { ok: false, message: "Akun admin tidak ditemukan." };
    }

    if (user.role === "SUPER_ADMIN") {
      const otherSuperAdmins = await prisma.adminUser.count({
        where: { role: "SUPER_ADMIN", active: true, id: { not: id } },
      });

      if (otherSuperAdmins === 0) {
        return {
          ok: false,
          message: "Tidak dapat menghapus Super Admin aktif terakhir.",
        };
      }
    }

    await prisma.adminUser.delete({ where: { id } });

    await recordAudit(actorFromSession(auth.session), {
      action: "admin_user.delete",
      entityType: "AdminUser",
      entityId: id,
      description: `${auth.actor} menghapus akun admin ${user.username}.`,
    });

    revalidateAdminViews();
    return { ok: true, message: `Akun ${user.username} berhasil dihapus.` };
  } catch (error) {
    console.error("deleteAdminUser gagal:", error);
    return { ok: false, message: "Akun admin gagal dihapus. Coba lagi." };
  }
}
