import { Suspense } from "react";
import type { Metadata } from "next";
import { CategoryManager } from "@/components/admin/category-manager";
import { adminCardClass } from "@/components/admin/styles";
import { getAdminCategories } from "@/lib/admin/queries/inventory";
import { requireAdminSession } from "@/lib/auth/require-admin";
import { canWrite } from "@/lib/auth/roles";

export const metadata: Metadata = {
  title: "Kelola Kategori",
};

export default function AdminKategoriPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <KategoriContent />
    </Suspense>
  );
}

async function KategoriContent() {
  const [session, categories] = await Promise.all([
    requireAdminSession(),
    getAdminCategories(),
  ]);

  return (
    <section className={`${adminCardClass} overflow-hidden`}>
      <CategoryManager
        categories={categories}
        readOnly={!canWrite(session.roleLevel)}
      />
    </section>
  );
}

function PageSkeleton() {
  return (
    <div aria-hidden="true" className="h-80 animate-pulse rounded-xl border border-stroke-primary bg-surface/70" />
  );
}
