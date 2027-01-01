"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { IconLogout } from "@tabler/icons-react";
import { logoutAdmin } from "@/lib/auth/actions";
import { useActionToast } from "@/components/providers/use-action-toast";
import { cn } from "@/lib/cn";

export function AdminLogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const notify = useActionToast();
  const [isPending, startTransition] = useTransition();

  function handleLogout() {
    if (isPending) {
      return;
    }

    startTransition(async () => {
      try {
        const result = await logoutAdmin();

        if (!result.success) {
          notify.error("Gagal keluar. Silakan coba lagi.", "Gagal keluar");
          return;
        }

        notify.success(
          "Anda telah keluar dari halaman admin.",
          "Berhasil keluar",
        );

        router.replace("/");
        router.refresh();
      } catch {
        notify.error("Gagal keluar. Silakan coba lagi.", "Gagal keluar");
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isPending}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-red-200 bg-surface px-3.5 text-sm font-semibold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-500/15 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
    >
      {isPending ? (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-red-200 border-t-red-600"
        />
      ) : (
        <IconLogout size={18} stroke={2} aria-hidden="true" />
      )}
      {isPending ? "Keluar..." : "Logout"}
    </button>
  );
}
