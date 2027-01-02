"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { IconBan } from "@tabler/icons-react";
import { cancelPermintaanAdmin } from "@/lib/admin/permintaan-actions";
import { useActionToast } from "@/components/providers/use-action-toast";
import { adminBtnDanger } from "./styles";

export function PermintaanCancelButton({
  permintaanId,
  nomor,
}: {
  permintaanId: string;
  nomor: string;
}) {
  const router = useRouter();
  const notify = useActionToast();
  const [isPending, startTransition] = useTransition();

  function handleCancel() {
    if (isPending) return;

    if (
      !window.confirm(
        `Batalkan (void) permintaan ${nomor}? Permintaan yang dibatalkan tidak dapat diproses lagi.`,
      )
    ) {
      return;
    }

    startTransition(async () => {
      try {
        const result = await cancelPermintaanAdmin({ permintaanId });

        if (result.ok) {
          notify.success(result.message ?? "Permintaan dibatalkan.");
          router.refresh();
          return;
        }

        notify.error(result.message);
      } catch {
        notify.error("Pembatalan gagal disimpan. Periksa koneksi lalu coba lagi.");
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleCancel}
      disabled={isPending}
      className={adminBtnDanger}
    >
      <IconBan size={16} stroke={1.25} aria-hidden="true" />
      {isPending ? "Membatalkan..." : "Batalkan Permintaan"}
    </button>
  );
}
