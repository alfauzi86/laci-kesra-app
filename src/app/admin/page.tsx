import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLogoutButton } from "@/components/auth/admin-logout-button";
import { PlaceholderPage } from "@/components/placeholder-page";
import { getAdminSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Admin",
  description: "Pengelolaan data barang dan persediaan LACI KESRA.",
};

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminPageFallback />}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/?login=admin");
  }

  return (
    <PlaceholderPage
      eyebrow="Bagian Kesejahteraan Rakyat"
      title="Halaman Admin"
      description="Kelola data barang, kategori, dan stok persediaan Kesra."
      icon="admin"
      featureName="Fitur Admin Segera Hadir"
      featureDescription="Halaman ini akan menjadi ruang pengelolaan data inventaris bagi administrator, mulai dari pencatatan barang hingga penyesuaian stok."
      points={[
        "Tambah, ubah, dan hapus data barang",
        "Pengelolaan kategori dan satuan barang",
        "Pengaturan stok minimum per barang",
        "Penyesuaian stok masuk dan keluar",
      ]}
      headerAction={<AdminLogoutButton />}
    />
  );
}

function AdminPageFallback() {
  return (
    <div className="page-backdrop">
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-16 pt-6 sm:px-6 sm:pb-20 sm:pt-8 lg:px-8 lg:pb-24 lg:pt-10">
        <div className="h-6 w-48 animate-pulse rounded-full bg-neutral-200/80" />
        <div className="mt-4 h-8 w-64 animate-pulse rounded-lg bg-neutral-200/80" />
        <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-neutral-200/70" />
        <div className="mt-8 h-80 animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70" />
      </div>
    </div>
  );
}
