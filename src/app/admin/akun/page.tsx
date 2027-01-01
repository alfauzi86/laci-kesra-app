import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminUserManager } from "@/components/admin/admin-user-manager";
import { adminCardClass } from "@/components/admin/styles";
import { getAdminUsers } from "@/lib/admin/queries/admins";
import { requireAdminSession } from "@/lib/auth/require-admin";

export const metadata: Metadata = {
  title: "Akun Admin",
};

export default function AdminAkunPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AkunContent />
    </Suspense>
  );
}

async function AkunContent() {
  const session = await requireAdminSession();

  if (session.roleLevel !== "SUPER_ADMIN") {
    return (
      <section className={`${adminCardClass} px-5 py-12 text-center`}>
        <h2 className="text-base font-bold text-neutral-900">Akses Dibatasi</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-neutral-500">
          Hanya Super Admin yang dapat mengelola akun admin. Hubungi Super Admin
          bila Anda memerlukan perubahan akun.
        </p>
      </section>
    );
  }

  const users = await getAdminUsers();

  return <AdminUserManager users={users} currentUserId={session.userId} />;
}

function PageSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-[32rem] animate-pulse rounded-2xl border border-neutral-200/70 bg-white/70"
    />
  );
}
