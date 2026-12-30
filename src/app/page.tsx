import { Suspense } from "react";
import type { Metadata } from "next";
import { DashboardData } from "@/components/dashboard/dashboard-data";
import { DashboardHero } from "@/components/dashboard/dashboard-hero";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import type { RawSearchParams } from "@/lib/inventory/params";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Ringkasan stok dan daftar persediaan barang Bagian Kesejahteraan Rakyat Kabupaten Kediri.",
};

type DashboardPageProps = {
  searchParams: Promise<RawSearchParams>;
};

export default function DashboardPage({ searchParams }: DashboardPageProps) {
  return (
    <div className="page-backdrop">
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-14 pt-6 sm:px-6 sm:pb-16 sm:pt-8 lg:px-8 lg:pb-20 lg:pt-10">
        <DashboardHero />

        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardData searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
