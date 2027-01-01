import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";
import type { AdminSessionData } from "@/lib/auth/session";

export type AuditActor = {
  username: string;
  userId?: string | null;
  role?: string | null;
};

export function actorFromSession(session: AdminSessionData): AuditActor {
  return {
    username: session.username,
    userId: session.userId,
    role: session.roleLevel,
  };
}

export type AuditEntry = {
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  description: string;
  metadata?: Prisma.InputJsonValue;
};

/**
 * Menyimpan catatan audit. Kegagalan pencatatan tidak boleh membatalkan
 * operasi utama yang sudah berhasil.
 */
export async function recordAudit(
  actor: AuditActor,
  entry: AuditEntry,
): Promise<void> {
  try {
    await getPrisma().auditLog.create({
      data: {
        actor: actor.username,
        actorId: actor.userId ?? null,
        actorRole: actor.role ?? null,
        action: entry.action,
        entityType: entry.entityType ?? null,
        entityId: entry.entityId ?? null,
        description: entry.description,
        metadata: entry.metadata,
      },
    });
  } catch (error) {
    console.error("recordAudit gagal:", error);
  }
}
