import { Suspense } from "react";
import type { Metadata } from "next";
import { EmployeeManager } from "@/components/admin/employee-manager";
import { adminCardClass } from "@/components/admin/styles";
import { getAdminEmployees } from "@/lib/admin/queries/inventory";
import { requireAdminSession } from "@/lib/auth/require-admin";
import { canWrite } from "@/lib/auth/roles";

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
  const [session, employees] = await Promise.all([
    requireAdminSession(),
    getAdminEmployees(),
  ]);

  return (
    <section className={`${adminCardClass} overflow-hidden`}>
      <EmployeeManager
        employees={employees}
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
