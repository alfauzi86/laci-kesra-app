"use client";

import { useState } from "react";
import { IconMinus, IconPlus, IconTrash } from "@tabler/icons-react";
import { cn } from "@/lib/cn";
import { getStockStatus } from "@/lib/inventory/status";
import type { PermintaanItemOption } from "@/lib/permintaan/types";

export type PermintaanItemRow = {
  item: PermintaanItemOption;
  jumlah: number;
};

type PermintaanItemListProps = {
  rows: PermintaanItemRow[];
  disabled?: boolean;
  onJumlahChange: (itemId: string, jumlah: number) => void;
  onRemove: (itemId: string) => void;
};

const stepperButtonClassName =
  "grid size-9 shrink-0 place-items-center text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-transparent";

function JumlahStepper({
  item,
  jumlah,
  disabled,
  onJumlahChange,
}: {
  item: PermintaanItemOption;
  jumlah: number;
  disabled: boolean;
  onJumlahChange: (itemId: string, jumlah: number) => void;
}) {
  // `draft` menyimpan teks input selama pengguna mengetik agar kolom bisa
  // dikosongkan sementara; nilai `null` berarti tampilkan jumlah dari induk.
  const [draft, setDraft] = useState<string | null>(null);
  const maxJumlah = Math.max(1, item.stock);
  const inputValue = draft ?? String(jumlah);
  const canDecrease = !disabled && jumlah > 1;
  const canIncrease = !disabled && jumlah < item.stock;

  function commit(raw: string) {
    if (raw.trim() === "") {
      setDraft(null);
      return;
    }

    const parsed = Number.parseInt(raw, 10);

    if (!Number.isFinite(parsed)) {
      setDraft(null);
      return;
    }

    const clamped = Math.min(Math.max(1, parsed), maxJumlah);
    setDraft(null);
    onJumlahChange(item.id, clamped);
  }

  return (
    <div
      role="group"
      aria-label={`Jumlah ${item.name}`}
      className="inline-flex items-center overflow-hidden rounded-[10px] border border-neutral-200 bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
    >
      <button
        type="button"
        onClick={() => {
          setDraft(null);
          onJumlahChange(item.id, jumlah - 1);
        }}
        disabled={!canDecrease}
        aria-label={`Kurangi jumlah ${item.name}`}
        className={stepperButtonClassName}
      >
        <IconMinus size={15} stroke={2.2} aria-hidden="true" />
      </button>

      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={inputValue}
        disabled={disabled}
        aria-label={`Jumlah ${item.name}`}
        onChange={(event) => {
          const raw = event.target.value.replace(/[^\d]/g, "").slice(0, 9);

          if (raw === "") {
            setDraft("");
            return;
          }

          const parsed = Number.parseInt(raw, 10);

          if (!Number.isFinite(parsed)) {
            return;
          }

          const clamped = Math.min(Math.max(1, parsed), maxJumlah);
          setDraft(String(clamped));
          onJumlahChange(item.id, clamped);
        }}
        onBlur={() => commit(inputValue)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit(inputValue);
          }
        }}
        className="h-9 w-12 border-x border-neutral-200 bg-transparent text-center text-sm font-semibold tabular-nums text-neutral-900 outline-none focus:bg-blue-50/50 disabled:opacity-60"
      />

      <button
        type="button"
        onClick={() => {
          setDraft(null);
          onJumlahChange(item.id, jumlah + 1);
        }}
        disabled={!canIncrease}
        aria-label={`Tambah jumlah ${item.name}`}
        title={
          !canIncrease && !disabled
            ? `Jumlah tidak boleh melebihi sisa stok (${item.stock} ${item.unit})`
            : undefined
        }
        className={stepperButtonClassName}
      >
        <IconPlus size={15} stroke={2.2} aria-hidden="true" />
      </button>
    </div>
  );
}

export function PermintaanItemList({
  rows,
  disabled = false,
  onJumlahChange,
  onRemove,
}: PermintaanItemListProps) {
  return (
    <ul aria-label="Daftar barang yang diminta">
      {rows.map(({ item, jumlah }) => {
        const status = getStockStatus(item.stock, item.minimumStock);

        return (
          <li
            key={item.id}
            className="border-b border-neutral-100 last:border-b-0"
          >
            <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 lg:px-6">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-md border border-neutral-200/70 bg-neutral-50 px-2 py-1 font-mono text-[11px] font-medium tracking-tight text-neutral-700">
                    {item.code}
                  </span>
                  <p className="text-sm font-semibold leading-snug text-neutral-900">
                    {item.name}
                  </p>
                </div>
                <p className="mt-1 text-xs text-neutral-500">
                  {item.category.name} &middot; Sisa stok:{" "}
                  <span
                    className={cn(
                      "font-semibold tabular-nums",
                      status === "habis"
                        ? "text-red-600"
                        : status === "menipis"
                          ? "text-yellow-700"
                          : "text-neutral-700",
                    )}
                  >
                    {item.stock} {item.unit}
                  </span>
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <JumlahStepper
                  item={item}
                  jumlah={jumlah}
                  disabled={disabled}
                  onJumlahChange={onJumlahChange}
                />

                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  disabled={disabled}
                  aria-label={`Hapus ${item.name} dari daftar permintaan`}
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-neutral-200 bg-surface text-neutral-500 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-500/15 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <IconTrash size={16} stroke={1.95} aria-hidden="true" />
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
