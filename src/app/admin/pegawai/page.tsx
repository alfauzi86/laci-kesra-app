import { Suspense } from "react";
import type { Metadata } from "next";
import { EmployeeManager } from "@/components/admin/employee-manager";
import { adminCardClass } from "@/components/admin/styles";
import { getAdminEmployees } from "@/lib/admin/queries/inventory";

export const metadata: Metadata = {
  title: "Kelola Pegawai",
};

export default function AdminPegawaiPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PegawaiContent />
    </Suspense>
  );
}

async function PegawaiContent() {
  const employees = await getAdminEmployees();

  return (
    <section className={`${adminCardClass} overflow-hidden`}>
      <EmployeeManager employees={employees} />
    </section>
  );
}

function PageSkeleton() {
  return (
    <div aria-hidden="true" className="h-80 animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70" />
  );
}
