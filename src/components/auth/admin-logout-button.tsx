"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { IconLogout } from "@tabler/icons-react";
import { logoutAdmin } from "@/lib/auth/actions";
import { useActionToast } from "@/components/providers/use-action-toast";
import { cn } from "@/lib/cn";
import { buttonDangerOutlineClass } from "@/components/ui/button-styles";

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
      className={cn(buttonDangerOutlineClass, "h-10 px-3.5", className)}
    >
      {isPending ? (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-red-200 border-t-red-600"
        />
      ) : (
        <IconLogout size={20} stroke={1.5} aria-hidden="true" />
      )}
      {isPending ? "Keluar..." : "Keluar"}
    </button>
  );
}
