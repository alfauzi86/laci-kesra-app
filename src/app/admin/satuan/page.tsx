import { Suspense } from "react";
import type { Metadata } from "next";
import { UnitManager } from "@/components/admin/unit-manager";
import { adminCardClass } from "@/components/admin/styles";
import { getAdminUnits } from "@/lib/admin/queries/inventory";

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
  const units = await getAdminUnits();

  return (
    <section className={`${adminCardClass} overflow-hidden`}>
      <UnitManager units={units} />
    </section>
  );
}

function PageSkeleton() {
  return (
    <div aria-hidden="true" className="h-80 animate-pulse rounded-2xl border border-neutral-200/70 bg-white/70" />
  );
}
