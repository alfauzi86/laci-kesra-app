import "server-only";

import { io } from "next/cache";
import { getPrisma } from "@/lib/prisma";

export type AppSettingData = {
  instansi: string;
  alamat: string | null;
  telepon: string | null;
  email: string | null;
  penandatangan: string | null;
  jabatan: string | null;
};

export const DEFAULT_INSTANSI = "Bagian Kesejahteraan Rakyat";

export async function getAppSetting(): Promise<AppSettingData> {
  await io();

  const row = await getPrisma().appSetting.findUnique({
    where: { id: 1 },
    select: {
      instansi: true,
      alamat: true,
      telepon: true,
      email: true,
      penandatangan: true,
      jabatan: true,
    },
  });

  return {
    instansi: row?.instansi?.trim() || DEFAULT_INSTANSI,
    alamat: row?.alamat ?? null,
    telepon: row?.telepon ?? null,
    email: row?.email ?? null,
    penandatangan: row?.penandatangan ?? null,
    jabatan: row?.jabatan ?? null,
  };
}
