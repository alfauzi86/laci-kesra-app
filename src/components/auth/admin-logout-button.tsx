"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@idds/react";
import { IconLogout } from "@tabler/icons-react";
import { logoutAdmin } from "@/lib/auth/actions";

export function AdminLogoutButton() {
  const router = useRouter();
  const { toast } = useToast();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleLogout() {
    if (isPending) {
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      try {
        const result = await logoutAdmin();

        if (!result.success) {
          setErrorMessage("Gagal keluar. Silakan coba lagi.");
          return;
        }

        toast({
          state: "positive",
          title: "Berhasil keluar",
          description: "Anda telah keluar dari halaman admin.",
        });

        router.replace("/");
        router.refresh();
      } catch {
        setErrorMessage("Gagal keluar. Silakan coba lagi.");
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <button
        type="button"
        onClick={handleLogout}
        disabled={isPending}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] border border-red-200 bg-surface px-4 text-sm font-semibold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-500/15 disabled:cursor-not-allowed disabled:opacity-60"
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

      {errorMessage ? (
        <p role="alert" className="text-xs font-medium text-red-600">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
