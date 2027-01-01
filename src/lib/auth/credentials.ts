import { createHash, timingSafeEqual } from "node:crypto";
import type { AdminRoleValue } from "./roles";
import { verifyPassword } from "./password";

function safeEqual(value: string, expected: string): boolean {
  const valueHash = createHash("sha256").update(value).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(valueHash, expectedHash);
}

export type AdminLoginActor = {
  userId: string | null;
  username: string;
  name: string;
  roleLevel: AdminRoleValue;
};

/**
 * Validasi kredensial admin bawaan melalui environment variable.
 * Mengembalikan false bila kredensial belum dikonfigurasi.
 */
export function verifyAdminCredentials(
  username: string,
  password: string,
): boolean {
  const expectedUsername = process.env.ADMIN_USERNAME;
  const expectedPassword = process.env.ADMIN_PASSWORD;

  if (!expectedUsername || !expectedPassword) {
    return false;
  }

  const usernameMatches = safeEqual(username, expectedUsername);
  const passwordMatches = safeEqual(password, expectedPassword);

  return usernameMatches && passwordMatches;
}

/**
 * Validasi login admin: akun database (AdminUser) diprioritaskan, lalu
 * kredensial environment sebagai fallback super admin awal.
 */
export async function verifyAdminLogin(
  username: string,
  password: string,
): Promise<AdminLoginActor | null> {
  const normalized = username.trim();

  if (!normalized || !password) {
    return null;
  }

  try {
    const { getPrisma } = await import("@/lib/prisma");
    const prisma = getPrisma();
    const user = await prisma.adminUser.findFirst({
      where: { username: { equals: normalized, mode: "insensitive" } },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        active: true,
        passwordHash: true,
      },
    });

    if (user) {
      if (!user.active || !verifyPassword(password, user.passwordHash)) {
        return null;
      }

      return {
        userId: user.id,
        username: user.username,
        name: user.name,
        roleLevel: user.role,
      };
    }
  } catch (error) {
    console.error("Pemeriksaan akun admin database gagal:", error);
  }

  if (verifyAdminCredentials(normalized, password)) {
    return {
      userId: null,
      username: process.env.ADMIN_USERNAME?.trim() || "admin",
      name: "Administrator",
      roleLevel: "SUPER_ADMIN",
    };
  }

  return null;
}

/** Nama admin bawaan dari environment (fallback). */
export function getAdminActor(): string {
  return process.env.ADMIN_USERNAME?.trim() || "admin";
}
