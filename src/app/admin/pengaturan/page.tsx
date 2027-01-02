import { Suspense } from "react";
import type { Metadata } from "next";
import { IconSettings } from "@tabler/icons-react";
import { SettingsForm } from "@/components/admin/settings-form";
import { adminCardClass } from "@/components/admin/styles";
import { getAppSetting } from "@/lib/admin/queries/settings";
import { requireAdminSession } from "@/lib/auth/require-admin";
import { canWrite } from "@/lib/auth/roles";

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
  const [session, setting] = await Promise.all([
    requireAdminSession(),
    getAppSetting(),
  ]);

  return (
    <section className={`${adminCardClass} overflow-hidden`}>
      <div className="flex items-start gap-3 border-b border-stroke-primary px-4 py-4 sm:px-5">
        <span
          aria-hidden="true"
          className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
        >
          <IconSettings size={20} stroke={1.5} />
        </span>
        <div>
          <h2 className="text-base font-bold text-content-primary">
            Pengaturan Instansi &amp; Kop Laporan
          </h2>
        </div>
      </div>

      <div className="px-4 py-5 sm:px-5 lg:px-6">
        <SettingsForm
          initial={setting}
          readOnly={!canWrite(session.roleLevel)}
        />
      </div>
    </section>
  );
}

function PageSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-[28rem] animate-pulse rounded-xl border border-stroke-primary bg-surface/70"
    />
  );
}
