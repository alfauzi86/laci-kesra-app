import "server-only";

import { io } from "next/cache";
import type {
  PermintaanStatus,
  StockMovementType,
} from "@/generated/prisma/enums";
import { getPrisma } from "@/lib/prisma";
import { getStockStatus } from "@/lib/inventory/status";
import type { StockStatus } from "@/lib/inventory/types";
import { isoToUtcDate } from "@/lib/permintaan/date";
import type { ReportQuery } from "../report-params";
import {
  REPORT_TYPE_LABEL,
  type ReportType,
} from "../shared";

export type StockReportRow = {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  stock: number;
  minimumStock: number;
  status: StockStatus;
  active: boolean;
};

export type StockReport = {
  type: "stok";
  rows: StockReportRow[];
  summary: {
    totalItems: number;
    activeItems: number;
    available: number;
    low: number;
    out: number;
    totalStock: number;
  };
};

export type MovementReportRow = {
  id: string;
  type: StockMovementType;
  date: Date;
  code: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  stockBefore: number;
  stockAfter: number;
  note: string | null;
  reference: string | null;
};

export type MovementReport = {
  type: "masuk" | "keluar";
  rows: MovementReportRow[];
  summary: {
    totalTransactions: number;
    totalQuantity: number;
    itemCount: number;
  };
};

export type PermintaanReportItemRow = {
  itemId: string;
  code: string;
  name: string;
  unit: string;
  category: string;
  jumlah: number;
  jumlahDisetujui: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "UNFULFILLED";
  catatan: string | null;
};

export type PermintaanReportRow = {
  id: string;
  nomor: string;
  tanggal: Date;
  namaPegawai: string;
  status: PermintaanStatus;
  itemCount: number;
  totalDiminta: number;
  totalDisetujui: number;
  catatan: string | null;
  items: PermintaanReportItemRow[];
};

export type PermintaanReport = {
  type: "permintaan";
  rows: PermintaanReportRow[];
  summary: {
    total: number;
    pending: number;
    partial: number;
    approved: number;
    rejected: number;
    cancelled: number;
    totalDiminta: number;
    totalDisetujui: number;
  };
};

export type ReportData =
  | StockReport
  | MovementReport
  | PermintaanReport;

export type FullReportData = {
  query: ReportQuery;
  title: string;
  categoryName: string | null;
  data: ReportData;
};

function resolveReportTypeLabel(type: ReportType): string {
  return REPORT_TYPE_LABEL[type];
}

export async function getReportData(
  query: ReportQuery,
): Promise<FullReportData> {
  await io();

  const prisma = getPrisma();
  const categoryName = query.category
    ? (
        await prisma.category.findUnique({
          where: { slug: query.category },
          select: { name: true },
        })
      )?.name ?? null
    : null;

  const categoryFilter = query.category
    ? { category: { slug: query.category } }
    : {};

  const title = resolveReportTypeLabel(query.type);

  if (query.type === "stok") {
    const rows = await prisma.item.findMany({
      where: categoryFilter,
      orderBy: [{ category: { name: "asc" } }, { code: "asc" }],
      select: {
        id: true,
        code: true,
        name: true,
        unit: { select: { name: true } },
        stock: true,
        minimumStock: true,
        active: true,
        category: { select: { name: true } },
      },
    });

    const mapped: StockReportRow[] = rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      category: row.category.name,
      unit: row.unit.name,
      stock: row.stock,
      minimumStock: row.minimumStock,
      status: getStockStatus(row.stock, row.minimumStock),
      active: row.active,
    }));

    return {
      query,
      title,
      categoryName,
      data: {
        type: "stok",
        rows: mapped,
        summary: {
          totalItems: mapped.length,
          activeItems: mapped.filter((row) => row.active).length,
          available: mapped.filter((row) => row.status === "tersedia").length,
          low: mapped.filter((row) => row.status === "menipis").length,
          out: mapped.filter((row) => row.status === "habis").length,
          totalStock: mapped.reduce((sum, row) => sum + row.stock, 0),
        },
      },
    };
  }

  if (query.type === "masuk" || query.type === "keluar") {
    const movementType: StockMovementType = query.type === "masuk" ? "IN" : "OUT";
    const rows = await prisma.stockMovement.findMany({
      where: {
        type: movementType,
        date: {
          gte: isoToUtcDate(query.dari),
          lte: isoToUtcDate(query.sampai),
        },
        ...(query.category ? { item: { category: { slug: query.category } } } : {}),
      },
      orderBy: [{ date: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        type: true,
        date: true,
        quantity: true,
        stockBefore: true,
        stockAfter: true,
        note: true,
        item: {
          select: {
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
    });

    const mapped: MovementReportRow[] = rows.map((row) => ({
      id: row.id,
      type: row.type,
      date: row.date,
      code: row.item.code,
      name: row.item.name,
      category: row.item.category.name,
      unit: row.item.unit.name,
      quantity: row.quantity,
      stockBefore: row.stockBefore,
      stockAfter: row.stockAfter,
      note: row.note,
      reference: row.permintaanItem?.permintaan.nomor ?? null,
    }));

    return {
      query,
      title,
      categoryName,
      data: {
        type: query.type,
        rows: mapped,
        summary: {
          totalTransactions: mapped.length,
          totalQuantity: mapped.reduce((sum, row) => sum + row.quantity, 0),
          itemCount: new Set(mapped.map((row) => row.code)).size,
        },
      },
    };
  }

  const rows = await prisma.permintaan.findMany({
    where: {
      tanggal: {
        gte: isoToUtcDate(query.dari),
        lte: isoToUtcDate(query.sampai),
      },
      ...(query.category
        ? { items: { some: { item: { category: { slug: query.category } } } } }
        : {}),
    },
    orderBy: [{ tanggal: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      nomor: true,
      tanggal: true,
      namaPegawai: true,
      status: true,
      catatan: true,
      items: {
        ...(query.category
          ? { where: { item: { category: { slug: query.category } } } }
          : {}),
        orderBy: { createdAt: "asc" },
        select: {
          itemId: true,
          jumlah: true,
          jumlahDisetujui: true,
          status: true,
          catatan: true,
          item: {
            select: {
              code: true,
              name: true,
              unit: { select: { name: true } },
              category: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  const mapped: PermintaanReportRow[] = rows.map((row) => ({
    id: row.id,
    nomor: row.nomor,
    tanggal: row.tanggal,
    namaPegawai: row.namaPegawai,
    status: row.status,
    itemCount: new Set(row.items.map((item) => item.itemId)).size,
    totalDiminta: row.items.reduce((sum, item) => sum + item.jumlah, 0),
    totalDisetujui: row.items.reduce(
      (sum, item) => sum + item.jumlahDisetujui,
      0,
    ),
    catatan: row.catatan,
    items: row.items.map((item) => ({
      itemId: item.itemId,
      code: item.item.code,
      name: item.item.name,
      unit: item.item.unit.name,
      category: item.item.category.name,
      jumlah: item.jumlah,
      jumlahDisetujui: item.jumlahDisetujui,
      status: item.status,
      catatan: item.catatan,
    })),
  }));

  const summary = {
    total: mapped.length,
    pending: mapped.filter((row) => row.status === "PENDING").length,
    partial: mapped.filter((row) => row.status === "PARTIAL").length,
    approved: mapped.filter((row) => row.status === "APPROVED").length,
    rejected: mapped.filter((row) => row.status === "REJECTED").length,
    cancelled: mapped.filter((row) => row.status === "CANCELLED").length,
    totalDiminta: mapped.reduce((sum, row) => sum + row.totalDiminta, 0),
    totalDisetujui: mapped.reduce((sum, row) => sum + row.totalDisetujui, 0),
  };

  return {
    query,
    title,
    categoryName,
    data: {
      type: "permintaan",
      rows: mapped,
      summary,
    },
  };
}
