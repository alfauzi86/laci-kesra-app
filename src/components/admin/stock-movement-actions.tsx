"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  IconArrowDownLeft,
  IconArrowUpRight,
  IconCircleCheck,
} from "@tabler/icons-react";
import type { ItemSelectOption } from "@/lib/admin/queries/inventory";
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
  const [modalType, setModalType] = useState<"IN" | "OUT" | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function handleSaved(message: string) {
    setModalType(null);
    setFeedback(message);
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setModalType("IN");
          }}
          className={adminBtnPrimary}
        >
          <IconArrowDownLeft size={17} stroke={2.2} aria-hidden="true" />
          Catat Barang Masuk
        </button>
        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setModalType("OUT");
          }}
          className={adminBtnSecondary}
        >
          <IconArrowUpRight size={17} stroke={2.2} aria-hidden="true" className="text-blue-600" />
          Catat Barang Keluar
        </button>
      </div>

      {feedback ? (
        <div
          role="status"
          className="mt-3 flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 px-3.5 py-3 text-sm text-green-800"
        >
          <IconCircleCheck size={18} stroke={2} aria-hidden="true" className="mt-0.5 shrink-0 text-green-600" />
          <p>{feedback}</p>
        </div>
      ) : null}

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
