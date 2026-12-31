import { Suspense } from "react";
import type { Metadata } from "next";
import { IconUsers } from "@tabler/icons-react";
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
      <div className="border-b border-neutral-200/80 px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
          >
            <IconUsers size={20} stroke={1.9} />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900">
              Manajemen Pegawai
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-neutral-500 sm:text-sm">
              Tambah, ubah, nonaktifkan, atau hapus nama pegawai yang dapat
              mengajukan permintaan barang.
            </p>
          </div>
        </div>
      </div>

      <EmployeeManager employees={employees} />
    </section>
  );
}

function PageSkeleton() {
  return (
    <div aria-hidden="true" className="h-80 animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70" />
  );
}
