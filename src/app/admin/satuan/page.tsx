import { Suspense } from "react";
import type { Metadata } from "next";
import { UnitManager } from "@/components/admin/unit-manager";
import { adminCardClass } from "@/components/admin/styles";
import { getAdminUnits } from "@/lib/admin/queries/inventory";
import { requireAdminSession } from "@/lib/auth/require-admin";
import { canWrite } from "@/lib/auth/roles";

export const metadata: Metadata = {
  title: "Kelola Satuan",
};

export default function AdminSatuanPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SatuanContent />
    </Suspense>
  );
}

async function SatuanContent() {
  const [session, units] = await Promise.all([
    requireAdminSession(),
    getAdminUnits(),
  ]);

  return (
    <section className={`${adminCardClass} overflow-hidden`}>
      <UnitManager units={units} readOnly={!canWrite(session.roleLevel)} />
    </section>
  );
}

function PageSkeleton() {
  return (
    <div aria-hidden="true" className="h-80 animate-pulse rounded-xl border border-stroke-primary bg-surface/70" />
  );
}
