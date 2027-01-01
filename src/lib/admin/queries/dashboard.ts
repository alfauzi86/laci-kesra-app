import "server-only";

import { io } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { summarizeStock } from "@/lib/inventory/status";
import type { InventorySummary } from "@/lib/inventory/types";
import {
  getPendingPermintaan,
  type PendingPermintaanSummary,
} from "./permintaan";
import type { StockMovementRow } from "./inventory";

export type AdminDashboardData = {
  inventory: InventorySummary;
  categoryCount: number;
  activeCategoryCount: number;
  employeeCount: number;
  activeEmployeeCount: number;
  pendingCount: number;
  partialCount: number;
  pendingList: PendingPermintaanSummary[];
  recentMovements: StockMovementRow[];
};

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  await io();

  const prisma = getPrisma();

  const [
    activeItems,
    categoryCount,
    activeCategoryCount,
    employeeCount,
    activeEmployeeCount,
    pendingCount,
    partialCount,
    pendingList,
    recentRows,
  ] = await Promise.all([
    prisma.item.findMany({
      where: { active: true },
      select: { stock: true, minimumStock: true },
    }),
    prisma.category.count(),
    prisma.category.count({ where: { items: { some: { active: true } } } }),
    prisma.employee.count(),
    prisma.employee.count({ where: { active: true } }),
    prisma.permintaan.count({ where: { status: "PENDING" } }),
    prisma.permintaan.count({ where: { status: "PARTIAL" } }),
    getPendingPermintaan(5),
    prisma.stockMovement.findMany({
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 6,
      select: {
        id: true,
        type: true,
        quantity: true,
        date: true,
        note: true,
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
          select: { permintaan: { select: { nomor: true } } },
        },
      },
    }),
  ]);

  return {
    inventory: summarizeStock(activeItems),
    categoryCount,
    activeCategoryCount,
    employeeCount,
    activeEmployeeCount,
    pendingCount,
    partialCount,
    pendingList,
    recentMovements: recentRows.map((row) => ({
      id: row.id,
      type: row.type,
      quantity: row.quantity,
      date: row.date,
      note: row.note,
      stockBefore: row.stockBefore,
      stockAfter: row.stockAfter,
      createdAt: row.createdAt,
      item: { ...row.item, unit: row.item.unit.name },
      reference: row.permintaanItem?.permintaan.nomor ?? null,
    })),
  };
}
