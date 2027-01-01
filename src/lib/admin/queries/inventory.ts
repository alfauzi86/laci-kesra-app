import "server-only";

import { io } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import type { StockMovementType } from "@/generated/prisma/enums";
import { getPrisma } from "@/lib/prisma";
import { isoToUtcDate } from "@/lib/permintaan/date";

export type AdminUnit = {
  id: string;
  name: string;
  itemCount: number;
};

export async function getAdminUnits(): Promise<AdminUnit[]> {
  await io();

  const rows = await getPrisma().unit.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      _count: { select: { items: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    itemCount: row._count.items,
  }));
}

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  itemCount: number;
  activeItemCount: number;
};

export async function getAdminCategories(): Promise<AdminCategory[]> {
  await io();

  const rows = await getPrisma().category.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { items: true } },
      items: {
        where: { active: true },
        select: { id: true },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    itemCount: row._count.items,
    activeItemCount: row.items.length,
  }));
}

export type AdminItemRow = {
  id: string;
  code: string;
  name: string;
  unitId: string;
  unit: string;
  stock: number;
  minimumStock: number;
  active: boolean;
  category: { id: string; name: string; slug: string };
  permintaanItemCount: number;
  movementCount: number;
};

export type ItemListQuery = {
  q: string;
  category: string | null;
  status: "active" | "inactive" | "all";
  page: number;
  perPage: number;
};

export type ItemListData = {
  rows: AdminItemRow[];
  total: number;
  page: number;
  totalPages: number;
  perPage: number;
};

export async function getAdminItemListData(
  query: ItemListQuery,
): Promise<ItemListData> {
  await io();

  const prisma = getPrisma();
  const where: Prisma.ItemWhereInput = {
    ...(query.category ? { category: { slug: query.category } } : {}),
    ...(query.status === "active"
      ? { active: true }
      : query.status === "inactive"
        ? { active: false }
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

  const rows = await prisma.item.findMany({
    where,
    orderBy: [
      { active: "desc" },
      { category: { name: "asc" } },
      { code: "asc" },
    ],
    skip: (page - 1) * query.perPage,
    take: query.perPage,
    select: {
      id: true,
      code: true,
      name: true,
      unitId: true,
      unit: { select: { name: true } },
      stock: true,
      minimumStock: true,
      active: true,
      category: { select: { id: true, name: true, slug: true } },
      _count: { select: { permintaanItems: true, movements: true } },
    },
  });

  return {
    rows: rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      unitId: row.unitId,
      unit: row.unit.name,
      stock: row.stock,
      minimumStock: row.minimumStock,
      active: row.active,
      category: row.category,
      permintaanItemCount: row._count.permintaanItems,
      movementCount: row._count.movements,
    })),
    total,
    page,
    totalPages,
    perPage: query.perPage,
  };
}

export type ItemSelectOption = {
  id: string;
  code: string;
  name: string;
  unit: string;
  stock: number;
  active: boolean;
  categoryName: string;
};

export async function getItemSelectOptions(): Promise<ItemSelectOption[]> {
  await io();

  const rows = await getPrisma().item.findMany({
    orderBy: [{ active: "desc" }, { name: "asc" }],
    select: {
      id: true,
      code: true,
      name: true,
      unit: { select: { name: true } },
      stock: true,
      active: true,
      category: { select: { name: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    name: row.name,
    unit: row.unit.name,
    stock: row.stock,
    active: row.active,
    categoryName: row.category.name,
  }));
}

export type StockMovementRow = {
  id: string;
  type: StockMovementType;
  quantity: number;
  date: Date;
  note: string | null;
  reason: string | null;
  stockBefore: number;
  stockAfter: number;
  createdAt: Date;
  item: {
    id: string;
    code: string;
    name: string;
    unit: string;
    category: { name: string };
  };
  reference: string | null;
};

export type MovementListQuery = {
  type: StockMovementType | "ALL";
  category: string | null;
  itemId: string | null;
  dari: string | null;
  sampai: string | null;
  page: number;
  perPage: number;
};

export type MovementListData = {
  rows: StockMovementRow[];
  total: number;
  page: number;
  totalPages: number;
  perPage: number;
};

export async function getStockMovementListData(
  query: MovementListQuery,
): Promise<MovementListData> {
  await io();

  const prisma = getPrisma();
  const where: Prisma.StockMovementWhereInput = {
    ...(query.type !== "ALL" ? { type: query.type } : {}),
    ...(query.itemId || query.category
      ? {
          item: {
            ...(query.itemId ? { id: query.itemId } : {}),
            ...(query.category ? { category: { slug: query.category } } : {}),
          },
        }
      : {}),
    ...(query.dari || query.sampai
      ? {
          date: {
            ...(query.dari ? { gte: isoToUtcDate(query.dari) } : {}),
            ...(query.sampai ? { lte: isoToUtcDate(query.sampai) } : {}),
          },
        }
      : {}),
  };

  const total = await prisma.stockMovement.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / query.perPage));
  const page = Math.min(Math.max(1, query.page), totalPages);

  const rows = await prisma.stockMovement.findMany({
    where,
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    skip: (page - 1) * query.perPage,
    take: query.perPage,
    select: {
      id: true,
      type: true,
      quantity: true,
      date: true,
      note: true,
      reason: true,
      stockBefore: true,
      stockAfter: true,
      createdAt: true,
      item: {
        select: {
          id: true,
          code: true,
          name: true,
          unit: { select: { name: true } },
          category: { select: { name: true } },
        },
      },
      permintaanItem: {
        select: {
          permintaan: { select: { nomor: true } },
        },
      },
    },
  });

  return {
    rows: rows.map((row) => ({
      id: row.id,
      type: row.type,
      quantity: row.quantity,
      date: row.date,
      note: row.note,
      reason: row.reason,
      stockBefore: row.stockBefore,
      stockAfter: row.stockAfter,
      createdAt: row.createdAt,
      item: {
        id: row.item.id,
        code: row.item.code,
        name: row.item.name,
        unit: row.item.unit.name,
        category: row.item.category,
      },
      reference: row.permintaanItem?.permintaan.nomor ?? null,
    })),
    total,
    page,
    totalPages,
    perPage: query.perPage,
  };
}

export type EmployeeRow = {
  id: string;
  name: string;
  active: boolean;
  createdAt: Date;
};

export async function getAdminEmployees(): Promise<EmployeeRow[]> {
  await io();

  return getPrisma().employee.findMany({
    orderBy: [{ active: "desc" }, { name: "asc" }],
    select: { id: true, name: true, active: true, createdAt: true },
  });
}
