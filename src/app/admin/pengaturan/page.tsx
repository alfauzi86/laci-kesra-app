import { Suspense } from "react";
import type { Metadata } from "next";
import { IconSettings } from "@tabler/icons-react";
import { SettingsForm } from "@/components/admin/settings-form";
import { adminCardClass } from "@/components/admin/styles";
import { getAppSetting } from "@/lib/admin/queries/settings";

export const metadata: Metadata = {
  title: "Pengaturan",
};

export default function AdminPengaturanPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PengaturanContent />
    </Suspense>
  );
}

async function PengaturanContent() {
  const setting = await getAppSetting();

  return (
    <section className={`${adminCardClass} overflow-hidden`}>
      <div className="flex items-start gap-3 border-b border-neutral-200/80 px-4 py-4 sm:px-5">
        <span
          aria-hidden="true"
          className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
        >
          <IconSettings size={20} stroke={1.9} />
        </span>
        <div>
          <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900">
            Pengaturan Instansi &amp; Kop Laporan
          </h2>
          <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-neutral-500 sm:text-sm">
            Nama instansi, alamat kontak, dan penandatangan yang digunakan pada
            laporan cetak maupun ekspor Excel dan PDF.
          </p>
        </div>
      </div>

      <div className="px-4 py-5 sm:px-5 lg:px-6">
        <SettingsForm initial={setting} />
      </div>
    </section>
  );
}

function PageSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-[28rem] animate-pulse rounded-2xl border border-neutral-200/70 bg-white/70"
    />
  );
}
