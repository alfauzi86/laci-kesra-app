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
    <div aria-hidden="true">
      <div className="h-14 animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70" />
      <div className="mt-6 h-64 animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70" />
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="page-backdrop">
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-24 pt-4 sm:px-6 sm:pb-20 sm:pt-5 lg:px-8 lg:pb-24 lg:pt-6 print:p-0">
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

      <div className="no-print">
        <AdminNav roleLevel={session.roleLevel} />
      </div>

      {children}
    </>
  );
}
