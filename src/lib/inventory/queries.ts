import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";
import { summarizeStock } from "./status";
import type {
  InventoryCategory,
  InventoryPage,
  InventoryQuery,
  InventorySummary,
} from "./types";

export async function getInventoryCategories(): Promise<InventoryCategory[]> {
  const categories = await getPrisma().category.findMany({
    where: { items: { some: { active: true } } },
    orderBy: { name: "asc" },
    select: {
      slug: true,
      name: true,
      _count: { select: { items: { where: { active: true } } } },
    },
  });

  return categories.map((category) => ({
    slug: category.slug,
    name: category.name,
    itemCount: category._count.items,
  }));
}

export async function getInventorySummary(): Promise<InventorySummary> {
  const rows = await getPrisma().item.findMany({
    where: { active: true },
    select: { stock: true, minimumStock: true },
  });

  return summarizeStock(rows);
}

export async function getInventoryPage(
  query: InventoryQuery,
): Promise<InventoryPage> {
  const prisma = getPrisma();

  const where: Prisma.ItemWhereInput = {
    active: true,
    ...(query.category
      ? { category: { slug: query.category } }
      : {}),
    ...(query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: "insensitive" } },
            { code: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const total = await prisma.item.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / query.perPage));
  const page = Math.min(Math.max(1, query.page), totalPages);

  const items =
    total === 0
      ? []
      : await prisma.item.findMany({
          where,
          orderBy: [{ category: { name: "asc" } }, { code: "asc" }],
          skip: (page - 1) * query.perPage,
          take: query.perPage,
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
        });

  return {
    items: items.map((item) => ({ ...item, unit: item.unit.name })),
    total,
    page,
    totalPages,
    perPage: query.perPage,
  };
}
