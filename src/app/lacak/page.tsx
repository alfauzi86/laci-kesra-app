import { Suspense } from "react";
import type { Metadata } from "next";
import { PermintaanTracker } from "@/components/permintaan/permintaan-tracker";
import { getPermintaanFormData } from "@/lib/permintaan/queries";
import { getStringParam } from "@/lib/admin/shared";
import type { RawSearchParams } from "@/lib/inventory/params";

export const metadata: Metadata = {
  title: "Lacak Permintaan",
  description:
    "Lacak status permintaan barang, ubah, atau batalkan permintaan yang masih menunggu.",
};

type LacakPageProps = {
  searchParams: Promise<RawSearchParams>;
};

export default function LacakPage({ searchParams }: LacakPageProps) {
  return (
    <div className="page-backdrop">
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-14 pt-6 sm:px-6 sm:pb-16 sm:pt-8 lg:px-8 lg:pb-20 lg:pt-10">
        <Suspense fallback={<TrackerSkeleton />}>
          <LacakContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function LacakContent({ searchParams }: LacakPageProps) {
  const raw = await searchParams;
  const nomor = getStringParam(raw.nomor).trim().toUpperCase().slice(0, 30);
  const data = await getPermintaanFormData();

  return (
    <PermintaanTracker
      initialNomor={nomor}
      today={data.today}
      categories={data.categories}
      items={data.items}
      pegawai={data.pegawai}
    />
  );
}

function TrackerSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-[26rem] animate-pulse rounded-2xl border border-neutral-200/70 bg-white/70"
    />
  );
}
