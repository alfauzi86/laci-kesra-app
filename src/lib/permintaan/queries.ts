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
  pegawai: string[];
};

export async function getPermintaanFormData(): Promise<PermintaanFormData> {
  // Tanggal hari ini dan nomor berikutnya harus dihitung saat request,
  // bukan saat prerender static shell.
  await io();

  const prisma = getPrisma();
  const today = todayIso();

  const [categories, items, pegawai, nomor] = await Promise.all([
    prisma.category.findMany({
      where: { items: { some: { active: true } } },
      orderBy: { name: "asc" },
      select: { slug: true, name: true },
    }),
    prisma.item.findMany({
      where: { active: true },
      orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
      select: {
        id: true,
        code: true,
        name: true,
        unit: { select: { name: true } },
        stock: true,
        minimumStock: true,
        category: {
          select: { slug: true, name: true },
        },
      },
    }),
    prisma.employee.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { name: true },
    }),
    getNextNomorPermintaan(today),
  ]);

  return {
    today,
    nomor,
    categories,
    items: items.map((item) => ({ ...item, unit: item.unit.name })),
    pegawai: pegawai.map((row) => row.name),
  };
}
