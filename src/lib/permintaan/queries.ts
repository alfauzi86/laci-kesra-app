import "server-only";

import { io } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { todayIso } from "./date";
import { getNextNomorPermintaan } from "./nomor";
import type { PermintaanCategory, PermintaanItemOption } from "./types";

export type PermintaanFormData = {
  today: string;
  nomor: string;
  categories: PermintaanCategory[];
  items: PermintaanItemOption[];
};

export async function getPermintaanFormData(): Promise<PermintaanFormData> {
  // Tanggal hari ini dan nomor berikutnya harus dihitung saat request,
  // bukan saat prerender static shell.
  await io();

  const prisma = getPrisma();
  const today = todayIso();

  const [categories, items, nomor] = await Promise.all([
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { slug: true, name: true },
    }),
    prisma.item.findMany({
      orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
      select: {
        id: true,
        code: true,
        name: true,
        unit: true,
        stock: true,
        minimumStock: true,
        category: {
          select: { slug: true, name: true },
        },
      },
    }),
    getNextNomorPermintaan(today),
  ]);

  return { today, nomor, categories, items };
}
