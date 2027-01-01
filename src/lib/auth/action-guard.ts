import "server-only";

import { getAdminSession } from "@/lib/auth/session";
import type { AdminSessionData } from "@/lib/auth/session";
import { canManageAdmins, canWrite } from "@/lib/auth/roles";
import type { AdminActionResult } from "@/lib/admin/types";

export type AdminActionGuard =
  | { ok: true; session: AdminSessionData; actor: string }
  | { ok: false; result: AdminActionResult };

async function guard(
  predicate: (roleLevel: string) => boolean,
  deniedMessage: string,
): Promise<AdminActionGuard> {
  const session = await getAdminSession();

  if (!session) {
    return {
      ok: false,
      result: {
        ok: false,
        message: "Sesi admin telah berakhir. Silakan masuk kembali.",
      },
    };
  }

  if (!predicate(session.roleLevel)) {
    return {
      ok: false,
      result: { ok: false, message: deniedMessage },
    };
  }

  return { ok: true, session, actor: session.username };
}

/** Guard untuk aksi admin operasional (tidak boleh pengamat). */
export async function requireWriterAction(): Promise<AdminActionGuard> {
  return guard(
    canWrite,
    "Akses ditolak. Peran Anda hanya dapat melihat data.",
  );
}

/** Guard untuk aksi pengelolaan akun admin (hanya super admin). */
export async function requireSuperAdminAction(): Promise<AdminActionGuard> {
  return guard(
    canManageAdmins,
    "Akses ditolak. Hanya Super Admin yang dapat mengelola akun admin.",
  );
}
