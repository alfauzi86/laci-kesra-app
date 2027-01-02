"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_MAX_AGE,
  ADMIN_HINT_COOKIE,
  ADMIN_SESSION_COOKIE,
} from "./constants";
import { verifyAdminLogin } from "./credentials";
import { createAdminSessionToken, getAdminSession } from "./session";
import { consumeRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { getPrisma } from "@/lib/prisma";
import { actorFromSession, recordAudit } from "@/lib/admin/audit";

export type LoginAdminResult = {
  success: boolean;
  message?: string;
};

const baseCookieOptions = {
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function loginAdmin(
  formData: FormData,
): Promise<LoginAdminResult> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return {
      success: false,
      message: "Nama pengguna dan kata sandi wajib diisi.",
    };
  }

  const rateLimitKey = `login:${await getClientIp()}`;
  const rateLimit = consumeRateLimit(rateLimitKey, 8, 10 * 60 * 1000);

  if (!rateLimit.allowed) {
    return {
      success: false,
      message: `Terlalu banyak percobaan masuk. Coba lagi dalam ${rateLimit.retryAfterSeconds} detik.`,
    };
  }

  const actor = await verifyAdminLogin(username, password);

  if (!actor) {
    return {
      success: false,
      message: "Nama pengguna atau kata sandi salah.",
    };
  }

  resetRateLimit(rateLimitKey);

  const token = await createAdminSessionToken({
    ...actor,
    issuedAt: Date.now(),
  });
  if (!token) {
    return {
      success: false,
      message: "Sesi admin belum dikonfigurasi di server.",
    };
  }

  if (actor.userId) {
    try {
      await getPrisma().adminUser.update({
        where: { id: actor.userId },
        data: { lastLoginAt: new Date() },
      });
    } catch (error) {
      console.error("Gagal memperbarui waktu login admin:", error);
    }
  }

  await recordAudit(
    {
      username: actor.username,
      userId: actor.userId,
      role: actor.roleLevel,
    },
    {
      action: "auth.login",
      entityType: "AdminUser",
      entityId: actor.userId,
      description: `${actor.name} (${actor.username}) masuk ke Panel Admin.`,
    },
  );

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    ...baseCookieOptions,
    httpOnly: true,
    maxAge: ADMIN_COOKIE_MAX_AGE,
  });

  // Penanda non-rahasia agar tombol Admin di sisi klien tahu harus langsung
  // membuka /admin. Otorisasi tetap divalidasi dari cookie sesi di server.
  cookieStore.set(ADMIN_HINT_COOKIE, "1", {
    ...baseCookieOptions,
    httpOnly: false,
    maxAge: ADMIN_COOKIE_MAX_AGE,
  });

  // Hindari halaman admin lama tersaji dari cache klien setelah sesi berubah.
  revalidatePath("/admin");

  return { success: true };
}

export async function logoutAdmin(): Promise<LoginAdminResult> {
  const session = await getAdminSession();

  if (session) {
    await recordAudit(actorFromSession(session), {
      action: "auth.logout",
      entityType: "AdminUser",
      entityId: session.userId,
      description: `${session.name} (${session.username}) keluar dari Panel Admin.`,
    });
  }

  const cookieStore = await cookies();

  cookieStore.set(ADMIN_SESSION_COOKIE, "", {
    ...baseCookieOptions,
    httpOnly: true,
    maxAge: 0,
  });
  cookieStore.set(ADMIN_HINT_COOKIE, "", {
    ...baseCookieOptions,
    httpOnly: false,
    maxAge: 0,
  });

  revalidatePath("/admin");

  return { success: true };
}
