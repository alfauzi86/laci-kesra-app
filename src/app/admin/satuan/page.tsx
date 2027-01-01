import { Suspense } from "react";
import type { Metadata } from "next";
import { IconRulerMeasure } from "@tabler/icons-react";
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
      <div className="border-b border-neutral-200/80 px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
          >
            <IconRulerMeasure size={20} stroke={1.9} />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900">
              Manajemen Satuan
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-neutral-500 sm:text-sm">
              Tambah, ubah, dan hapus satuan barang persediaan.
            </p>
          </div>
        </div>
      </div>

      <UnitManager units={units} />
    </section>
  );
}

function PageSkeleton() {
  return (
    <div aria-hidden="true" className="h-80 animate-pulse rounded-2xl border border-neutral-200/70 bg-white/70" />
  );
}
