import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdminSession } from "@/lib/auth/require-admin";

export const metadata: Metadata = {
  title: "Admin",
  description:
    "Panel pengelolaan permintaan, barang, stok, kategori, pegawai, dan laporan LACI KESRA.",
};

function AdminShellFallback() {
  return (
    <div aria-hidden="true" className="lg:flex lg:items-start lg:gap-6">
      <div className="hidden h-[420px] w-60 shrink-0 animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70 lg:block" />
      <div className="min-w-0 flex-1">
        <div className="h-[58px] animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70 lg:hidden" />
        <div className="mt-4 h-64 animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70 lg:mt-0" />
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="page-backdrop">
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-24 pt-4 sm:px-6 sm:pb-20 sm:pt-5 lg:px-8 lg:pb-10 lg:pt-6 print:p-0">
        <Suspense fallback={<AdminShellFallback />}>
          <AdminLayoutContent>{children}</AdminLayoutContent>
        </Suspense>
      </div>
    </div>
  );
}

async function AdminLayoutContent({ children }: { children: ReactNode }) {
  const session = await requireAdminSession();

  return (
    <>
      <h1 className="sr-only">Panel Admin</h1>

      <div className="lg:flex lg:items-start lg:gap-6">
        <aside className="no-print lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:w-60 lg:shrink-0 lg:overflow-y-auto">
          <AdminNav roleLevel={session.roleLevel} />
        </aside>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </>
  );
}
