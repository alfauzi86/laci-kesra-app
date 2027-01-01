"use server";

import { requireWriterAction } from "@/lib/auth/action-guard";
import { actorFromSession, recordAudit } from "@/lib/admin/audit";
import { getPrisma } from "@/lib/prisma";
import { revalidateAdminViews } from "./revalidate";
import type { AdminActionResult } from "./types";

const MAX_SHORT = 120;
const MAX_LONG = 300;

type SettingInput = {
  instansi: string;
  alamat?: string;
  telepon?: string;
  email?: string;
  penandatangan?: string;
  jabatan?: string;
};

function clean(value: unknown, max: number): string {
  return typeof value === "string"
    ? value.trim().replace(/\s+/g, " ").slice(0, max)
    : "";
}

export async function updateAppSetting(
  input: SettingInput,
): Promise<AdminActionResult> {
  const auth = await requireWriterAction();
  if (!auth.ok) return auth.result;

  const instansi = clean(input?.instansi, MAX_SHORT);
  const alamat = clean(input?.alamat, MAX_LONG) || null;
  const telepon = clean(input?.telepon, MAX_SHORT) || null;
  const email = clean(input?.email, MAX_SHORT) || null;
  const penandatangan = clean(input?.penandatangan, MAX_SHORT) || null;
  const jabatan = clean(input?.jabatan, MAX_SHORT) || null;
  const fieldErrors: Record<string, string> = {};

  if (!instansi) {
    fieldErrors.instansi = "Nama instansi wajib diisi.";
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fieldErrors.email = "Format email tidak valid.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: "Periksa kembali data pengaturan.",
      fieldErrors,
    };
  }

  try {
    await getPrisma().appSetting.upsert({
      where: { id: 1 },
      update: { instansi, alamat, telepon, email, penandatangan, jabatan },
      create: {
        id: 1,
        instansi,
        alamat,
        telepon,
        email,
        penandatangan,
        jabatan,
      },
    });

    await recordAudit(actorFromSession(auth.session), {
      action: "pengaturan.update",
      entityType: "AppSetting",
      entityId: "1",
      description: `${auth.actor} memperbarui pengaturan instansi & kop laporan.`,
    });

    revalidateAdminViews();
    return { ok: true, message: "Pengaturan berhasil disimpan." };
  } catch (error) {
    console.error("updateAppSetting gagal:", error);
    return { ok: false, message: "Pengaturan gagal disimpan. Coba lagi." };
  }
}
