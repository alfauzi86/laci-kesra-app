import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { AdminLogoutButton } from "@/components/auth/admin-logout-button";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdminSession } from "@/lib/auth/require-admin";

export const metadata: Metadata = {
  title: "Admin",
  description:
    "Panel pengelolaan permintaan, barang, stok, kategori, pegawai, dan laporan LACI KESRA.",
};

function AdminShellFallback() {
  return (
    <div aria-hidden="true">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="h-6 w-48 animate-pulse rounded-full bg-neutral-200/80" />
          <div className="mt-4 h-9 w-64 animate-pulse rounded-lg bg-neutral-200/80" />
          <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-neutral-200/70" />
        </div>
        <div className="h-11 w-28 animate-pulse rounded-[10px] bg-neutral-200/80" />
      </div>
      <div className="mt-6 h-14 animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70" />
      <div className="mt-6 h-64 animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70" />
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="page-backdrop">
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-24 pt-6 sm:px-6 sm:pb-20 sm:pt-8 lg:px-8 lg:pb-24 lg:pt-10 print:p-0">
        <Suspense fallback={<AdminShellFallback />}>
          <AdminLayoutContent>{children}</AdminLayoutContent>
        </Suspense>
      </div>
    </div>
  );
}

async function AdminLayoutContent({ children }: { children: ReactNode }) {
  await requireAdminSession();

  return (
    <>
      <div className="no-print mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-blue-200/70 bg-surface/80 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-blue-700 shadow-[0_1px_2px_rgba(16,24,40,0.04)] backdrop-blur sm:text-[11px]">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-blue-500" />
            Bagian Kesejahteraan Rakyat
          </p>
          <h1 className="mt-3.5 text-[26px] font-bold leading-tight tracking-[-0.03em] text-neutral-900 sm:text-[32px] lg:text-[34px]">
            Panel Admin
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600 sm:text-[15px]">
            Kelola permintaan barang, persediaan, kategori, pegawai, dan
            laporan LACI KESRA.
          </p>
        </div>
        <div className="shrink-0">
          <AdminLogoutButton />
        </div>
      </div>

      <div className="no-print">
        <AdminNav />
      </div>

      {children}
    </>
  );
}
