import "server-only";

import { io } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";

export type AuditLogRow = {
  id: string;
  actor: string;
  actorRole: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  description: string;
  createdAt: Date;
};

export type AuditLogQuery = {
  q: string;
  actor: string;
  action: string;
  page: number;
  perPage: number;
};

export type AuditLogListData = {
  rows: AuditLogRow[];
  total: number;
  page: number;
  totalPages: number;
  perPage: number;
};

export async function getAuditLogListData(
  query: AuditLogQuery,
): Promise<AuditLogListData> {
  await io();

  const prisma = getPrisma();
  const where: Prisma.AuditLogWhereInput = {
    ...(query.actor ? { actor: { equals: query.actor, mode: "insensitive" } } : {}),
    ...(query.action ? { action: { startsWith: query.action } } : {}),
    ...(query.q
      ? {
          OR: [
            { description: { contains: query.q, mode: "insensitive" } },
            { actor: { contains: query.q, mode: "insensitive" } },
            { entityId: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const total = await prisma.auditLog.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / query.perPage));
  const page = Math.min(Math.max(1, query.page), totalPages);

  const rows = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * query.perPage,
    take: query.perPage,
    select: {
      id: true,
      actor: true,
      actorRole: true,
      action: true,
      entityType: true,
      entityId: true,
      description: true,
      createdAt: true,
    },
  });

  return { rows, total, page, totalPages, perPage: query.perPage };
}

export async function getAuditActors(): Promise<string[]> {
  await io();

  const rows = await getPrisma().auditLog.findMany({
    distinct: ["actor"],
    orderBy: { actor: "asc" },
    select: { actor: true },
    take: 100,
  });

  return rows.map((row) => row.actor);
}
