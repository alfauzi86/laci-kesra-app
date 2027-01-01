import "server-only";

import { io } from "next/cache";
import type {
  PermintaanStatus,
  PermintaanItemStatus,
  StockMovementType,
} from "@/generated/prisma/enums";
import { getPrisma } from "@/lib/prisma";

export type PermintaanListQuery = {
  status: PermintaanStatus | "ALL";
  q: string;
  page: number;
  perPage: number;
};

export type PermintaanListRow = {
  id: string;
  nomor: string;
  tanggal: Date;
  namaPegawai: string;
  status: PermintaanStatus;
  itemCount: number;
  totalJumlah: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
};

export type PermintaanDetailItem = {
  id: string;
  itemId: string;
  jumlah: number;
  jumlahDisetujui: number;
  status: PermintaanItemStatus;
  catatan: string | null;
  item: {
    id: string;
    code: string;
    name: string;
    unit: string;
    stock: number;
    minimumStock: number;
    active: boolean;
    category: { name: string };
  };
  movement: {
    id: string;
    quantity: number;
    date: Date;
  } | null;
};

export type PermintaanDetail = {
  id: string;
  nomor: string;
  tanggal: Date;
  namaPegawai: string;
  status: PermintaanStatus;
  catatan: string | null;
  diputuskanAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  items: PermintaanDetailItem[];
};

export type PermintaanListData = {
  rows: PermintaanListRow[];
  total: number;
  page: number;
  totalPages: number;
  perPage: number;
  counts: Record<PermintaanStatus | "ALL", number>;
};

const PERMINTAAN_STATUSES: PermintaanStatus[] = [
  "PENDING",
  "PARTIAL",
  "APPROVED",
  "REJECTED",
];

export async function getPermintaanListData(
  query: PermintaanListQuery,
): Promise<PermintaanListData> {
  await io();

  const prisma = getPrisma();
  const where = {
    ...(query.status !== "ALL" ? { status: query.status } : {}),
    ...(query.q
      ? {
          OR: [
            { nomor: { contains: query.q, mode: "insensitive" as const } },
            { namaPegawai: { contains: query.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [total, grouped] = await Promise.all([
    prisma.permintaan.count({ where }),
    prisma.permintaan.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / query.perPage));
  const page = Math.min(Math.max(1, query.page), totalPages);

  const rawRows = await prisma.permintaan.findMany({
    where,
    orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
    skip: (page - 1) * query.perPage,
    take: query.perPage,
    select: {
      id: true,
      nomor: true,
      tanggal: true,
      namaPegawai: true,
      status: true,
      items: {
        select: { jumlah: true, status: true },
      },
    },
  });

  const counts: Record<PermintaanStatus | "ALL", number> = {
    ALL: 0,
    PENDING: 0,
    PARTIAL: 0,
    APPROVED: 0,
    REJECTED: 0,
  };

  for (const group of grouped) {
    counts[group.status] = group._count._all;
    counts.ALL += group._count._all;
  }

  const rows: PermintaanListRow[] = rawRows.map((row) => {
    const decisionItems = row.items.filter((item) => item.status !== "UNFULFILLED");

    return {
      id: row.id,
      nomor: row.nomor,
      tanggal: row.tanggal,
      namaPegawai: row.namaPegawai,
      status: row.status,
      itemCount: decisionItems.length,
      totalJumlah: row.items.reduce((sum, item) => sum + item.jumlah, 0),
      pendingCount: decisionItems.filter((item) => item.status === "PENDING").length,
      approvedCount: decisionItems.filter((item) => item.status === "APPROVED").length,
      rejectedCount: decisionItems.filter((item) => item.status === "REJECTED").length,
    };
  });

  return {
    rows,
    total,
    page,
    totalPages,
    perPage: query.perPage,
    counts,
  };
}

export async function getPermintaanDetail(
  id: string,
): Promise<PermintaanDetail | null> {
  await io();

  const detail = await getPrisma().permintaan.findUnique({
    where: { id },
    select: {
      id: true,
      nomor: true,
      tanggal: true,
      namaPegawai: true,
      status: true,
      catatan: true,
      diputuskanAt: true,
      createdAt: true,
      updatedAt: true,
      items: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          itemId: true,
          jumlah: true,
          jumlahDisetujui: true,
          status: true,
          catatan: true,
          item: {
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
          },
          movement: {
            select: { id: true, quantity: true, date: true },
          },
        },
      },
    },
  });

  if (!detail) {
    return null;
  }

  return {
    ...detail,
    items: detail.items.map((item) => ({
      ...item,
      item: { ...item.item, unit: item.item.unit.name },
    })),
  };
}

export type PendingPermintaanSummary = {
  id: string;
  nomor: string;
  tanggal: Date;
  namaPegawai: string;
  status: PermintaanStatus;
  itemCount: number;
  totalJumlah: number;
};

export async function getPendingPermintaan(
  limit = 5,
): Promise<PendingPermintaanSummary[]> {
  const rows = await getPrisma().permintaan.findMany({
    where: { status: { in: ["PENDING", "PARTIAL"] } },
    orderBy: [{ tanggal: "asc" }, { createdAt: "asc" }],
    take: limit,
    select: {
      id: true,
      nomor: true,
      tanggal: true,
      namaPegawai: true,
      status: true,
      items: { select: { jumlah: true, status: true } },
    },
  });

  return rows.map((row) => {
    const decisionItems = row.items.filter((item) => item.status !== "UNFULFILLED");

    return {
      id: row.id,
      nomor: row.nomor,
      tanggal: row.tanggal,
      namaPegawai: row.namaPegawai,
      status: row.status,
      itemCount: decisionItems.length,
      totalJumlah: row.items.reduce((sum, item) => sum + item.jumlah, 0),
    };
  });
}

export const PERMINTAAN_FILTER_STATUSES = PERMINTAAN_STATUSES;
export const MOVEMENT_FILTER_TYPES: StockMovementType[] = ["IN", "OUT"];
