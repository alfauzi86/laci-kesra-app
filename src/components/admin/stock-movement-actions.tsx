"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  IconArrowDownLeft,
  IconArrowUpRight,
} from "@tabler/icons-react";
import type { ItemSelectOption } from "@/lib/admin/queries/inventory";
import { useActionToast } from "@/components/providers/use-action-toast";
import { adminBtnPrimary, adminBtnSecondary } from "./styles";
import { MovementModal } from "./item-manager";

export function StockMovementActions({
  items,
  today,
}: {
  items: ItemSelectOption[];
  today: string;
}) {
  const router = useRouter();
  const notify = useActionToast();
  const [modalType, setModalType] = useState<"IN" | "OUT" | null>(null);
  const [, startTransition] = useTransition();

  function handleSaved(message: string) {
    setModalType(null);
    notify.success(message);
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setModalType("IN")}
          className={adminBtnPrimary}
        >
          <IconArrowDownLeft size={17} stroke={2.2} aria-hidden="true" />
          Catat Barang Masuk
        </button>
        <button
          type="button"
          onClick={() => setModalType("OUT")}
          className={adminBtnSecondary}
        >
          <IconArrowUpRight size={17} stroke={2.2} aria-hidden="true" className="text-blue-600" />
          Catat Barang Keluar
        </button>
      </div>

      {modalType ? (
        <MovementModal
          key={modalType}
          type={modalType}
          items={items}
          today={today}
          onClose={() => setModalType(null)}
          onSaved={handleSaved}
        />
      ) : null}
    </>
  );
}
