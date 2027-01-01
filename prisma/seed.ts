import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { inventoryCategories, inventoryItems } from "../src/data/inventory";
import { dummyPegawai } from "../src/data/pegawai";
import { summarizeStock } from "../src/lib/inventory/status";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL belum diatur. Salin .env.example menjadi .env lalu isi koneksi PostgreSQL.",
  );
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main() {
  const categoryIdBySlug = new Map<string, string>();

  for (const category of inventoryCategories) {
    const row = await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name },
      create: category,
    });

    categoryIdBySlug.set(row.slug, row.id);
  }

  const unitIdByName = new Map<string, string>();
  const unitNames = new Set(
    inventoryItems.map((item) => item.unit.trim().toLowerCase()).filter(Boolean),
  );

  for (const name of unitNames) {
    const existing = await prisma.unit.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    });
    const row =
      existing ??
      (await prisma.unit.create({
        data: { name },
        select: { id: true },
      }));

    unitIdByName.set(name, row.id);
  }

  for (const item of inventoryItems) {
    const categoryId = categoryIdBySlug.get(item.categorySlug);
    const unitId = unitIdByName.get(item.unit.trim().toLowerCase());

    if (!categoryId) {
      throw new Error(
        `Kategori "${item.categorySlug}" untuk barang ${item.code} tidak ditemukan.`,
      );
    }

    if (!unitId) {
      throw new Error(
        `Satuan "${item.unit}" untuk barang ${item.code} tidak ditemukan.`,
      );
    }

    const data = {
      name: item.name,
      unitId,
      stock: item.stock,
      minimumStock: item.minimumStock,
      categoryId,
    };

    await prisma.item.upsert({
      where: { code: item.code },
      update: data,
      create: { code: item.code, ...data },
    });
  }

  for (const nama of dummyPegawai) {
    await prisma.employee.upsert({
      where: { name: nama },
      update: {},
      create: { name: nama },
    });
  }

  const summary = summarizeStock(inventoryItems);

  console.log(
    `Seed selesai: ${summary.total} jenis barang dalam ${inventoryCategories.length} kategori ` +
      `(${summary.available} tersedia, ${summary.low} menipis, ${summary.out} habis).`,
  );
}

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
