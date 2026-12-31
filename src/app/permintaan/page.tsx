import { Suspense } from "react";
import type { Metadata } from "next";
import { PermintaanData } from "@/components/permintaan/permintaan-data";
import { PermintaanHero } from "@/components/permintaan/permintaan-hero";
import { PermintaanSkeleton } from "@/components/permintaan/permintaan-skeleton";

export const metadata: Metadata = {
  title: "Permintaan",
  description:
    "Fitur pengajuan dan pemantauan permintaan barang persediaan Kesra.",
};

export default function PermintaanPage() {
  return (
    <div className="page-backdrop">
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-14 pt-6 sm:px-6 sm:pb-16 sm:pt-8 lg:px-8 lg:pb-20 lg:pt-10">
        <PermintaanHero />

        <Suspense fallback={<PermintaanSkeleton />}>
          <PermintaanData />
        </Suspense>
      </div>
    </div>
  );
}
