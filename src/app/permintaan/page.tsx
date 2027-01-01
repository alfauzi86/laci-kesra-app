import { Suspense } from "react";
import type { Metadata } from "next";
import { PermintaanData } from "@/components/permintaan/permintaan-data";
import { PermintaanSkeleton } from "@/components/permintaan/permintaan-skeleton";
import type { RawSearchParams } from "@/lib/inventory/params";

export const metadata: Metadata = {
  title: "Permintaan",
  description:
    "Fitur pengajuan dan pemantauan permintaan barang persediaan Kesra.",
};

type PermintaanPageProps = {
  searchParams: Promise<RawSearchParams>;
};

export default function PermintaanPage({ searchParams }: PermintaanPageProps) {
  return (
    <div className="page-backdrop">
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-14 pt-4 sm:px-6 sm:pb-16 sm:pt-5 lg:px-8 lg:pb-20 lg:pt-6">
        <h1 className="sr-only">Permintaan Barang</h1>

        <Suspense fallback={<PermintaanSkeleton />}>
          <PermintaanData searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
