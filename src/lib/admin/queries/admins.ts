import "server-only";

import { io } from "next/cache";
import type { AdminRole } from "@/generated/prisma/enums";
import { getPrisma } from "@/lib/prisma";

export type AdminUserRow = {
  id: string;
  username: string;
  name: string;
  role: AdminRole;
  active: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
};

export async function getAdminUsers(): Promise<AdminUserRow[]> {
  await io();

  return getPrisma().adminUser.findMany({
    orderBy: [{ active: "desc" }, { role: "asc" }, { username: "asc" }],
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
      active: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });
}
