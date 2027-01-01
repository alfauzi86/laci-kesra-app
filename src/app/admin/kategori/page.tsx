import { Suspense } from "react";
import type { Metadata } from "next";
import { CategoryManager } from "@/components/admin/category-manager";
import { adminCardClass } from "@/components/admin/styles";
import { getAdminCategories } from "@/lib/admin/queries/inventory";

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
  const categories = await getAdminCategories();

  return (
    <section className={`${adminCardClass} overflow-hidden`}>
      <CategoryManager categories={categories} />
    </section>
  );
}

function PageSkeleton() {
  return (
    <div aria-hidden="true" className="h-80 animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70" />
  );
}
