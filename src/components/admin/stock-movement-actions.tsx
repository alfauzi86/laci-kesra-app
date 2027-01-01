"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@idds/react";
import {
  IconAdjustmentsHorizontal,
  IconAlertCircle,
  IconArrowDownLeft,
  IconArrowUpRight,
} from "@tabler/icons-react";
import type { ItemSelectOption } from "@/lib/admin/queries/inventory";
import { adjustItemStock } from "@/lib/admin/inventory-actions";
import { formatNumber } from "@/lib/admin/shared";
import { useActionToast } from "@/components/providers/use-action-toast";
import { cn } from "@/lib/cn";
import {
  adminBtnPrimary,
  adminBtnSecondary,
  adminInputClass,
  adminLabelClass,
} from "./styles";
import { MovementModal } from "./item-manager";

export function StockMovementActions({
  items,
  today,
  readOnly = false,
}: {
  items: ItemSelectOption[];
  today: string;
  readOnly?: boolean;
}) {
  const router = useRouter();
  const notify = useActionToast();
  const [modalType, setModalType] = useState<"IN" | "OUT" | "ADJUST" | null>(
    null,
  );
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
      {!readOnly ? (
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-nowrap sm:items-center">
          <button
            type="button"
            onClick={() => setModalType("IN")}
            aria-label="Catat Barang Masuk"
            className={cn(adminBtnPrimary, "px-1.5 text-xs sm:px-4 sm:text-sm")}
          >
            <IconArrowDownLeft size={17} stroke={2.2} aria-hidden="true" className="shrink-0" />
            <span className="sm:hidden">Masuk</span>
            <span className="hidden sm:inline">Catat Barang Masuk</span>
          </button>
          <button
            type="button"
            onClick={() => setModalType("OUT")}
            aria-label="Catat Barang Keluar"
            className={cn(adminBtnSecondary, "px-1.5 text-xs sm:px-4 sm:text-sm")}
          >
            <IconArrowUpRight size={17} stroke={2.2} aria-hidden="true" className="shrink-0 text-blue-600" />
            <span className="sm:hidden">Keluar</span>
            <span className="hidden sm:inline">Catat Barang Keluar</span>
          </button>
          <button
            type="button"
            onClick={() => setModalType("ADJUST")}
            aria-label="Penyesuaian Stok"
            className={cn(adminBtnSecondary, "px-1.5 text-xs sm:px-4 sm:text-sm")}
          >
            <IconAdjustmentsHorizontal size={17} stroke={2.2} aria-hidden="true" className="shrink-0 text-amber-600" />
            <span className="sm:hidden">Sesuaikan</span>
            <span className="hidden sm:inline">Penyesuaian Stok</span>
          </button>
        </div>
      ) : null}

      {modalType === "IN" || modalType === "OUT" ? (
        <MovementModal
          key={modalType}
          type={modalType}
          items={items}
          today={today}
          onClose={() => setModalType(null)}
          onSaved={handleSaved}
        />
      ) : null}

      {modalType === "ADJUST" ? (
        <AdjustmentModal
          items={items}
          today={today}
          onClose={() => setModalType(null)}
          onSaved={handleSaved}
        />
      ) : null}
    </>
  );
}

function AdjustmentModal({
  items,
  today,
  onClose,
  onSaved,
}: {
  items: ItemSelectOption[];
  today: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const notify = useActionToast();
  const [itemId, setItemId] = useState(items[0]?.id ?? "");
  const [newStock, setNewStock] = useState("");
  const [date, setDate] = useState(today);
  const [reason, setReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const selectedItem = items.find((item) => item.id === itemId) ?? null;
  const parsedStock = newStock === "" ? null : Number(newStock);
  const stockDiff =
    selectedItem && parsedStock !== null && Number.isInteger(parsedStock)
      ? parsedStock - selectedItem.stock
      : null;

  function handleClose() {
    if (isPending) return;
    onClose();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    if (!itemId) {
      setErrorMessage("Pilih barang terlebih dahulu.");
      return;
    }

    if (newStock === "" || !Number.isInteger(parsedStock) || (parsedStock ?? -1) < 0) {
      setErrorMessage("Stok fisik harus bilangan bulat 0 atau lebih.");
      return;
    }

    if (!reason.trim()) {
      setErrorMessage("Alasan penyesuaian wajib diisi.");
      return;
    }

    if (!date || date > today) {
      setErrorMessage("Tanggal penyesuaian tidak boleh melebihi hari ini.");
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      try {
        const result = await adjustItemStock({
          itemId,
          newStock: parsedStock ?? 0,
          date,
          reason,
        });

        if (result.ok) {
          onSaved(result.message ?? "Penyesuaian stok disimpan.");
          return;
        }

        notify.error(result.message);
      } catch {
        notify.error("Terjadi kesalahan. Periksa koneksi lalu coba lagi.");
      }
    });
  }

  return (
    <Modal
      open
      onClose={handleClose}
      title="Penyesuaian Stok (Stock Opname)"
      size="md"
      paddingBody="20px 24px"
      closeLabel="Tutup formulir penyesuaian stok"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
          >
            <IconAlertCircle size={18} stroke={2} aria-hidden="true" className="mt-0.5 shrink-0 text-red-500" />
            <p>{errorMessage}</p>
          </div>
        ) : null}

        <div>
          <label htmlFor="adjust-item" className={adminLabelClass}>
            Barang <span className="text-red-500">*</span>
          </label>
          <select
            id="adjust-item"
            value={itemId}
            onChange={(event) => setItemId(event.target.value)}
            disabled={isPending || items.length === 0}
            className={adminInputClass}
            required
          >
            {items.length === 0 ? <option value="">Belum ada barang</option> : null}
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.code} — {item.name} ({formatNumber(item.stock)} {item.unit})
                {!item.active ? " [nonaktif]" : ""}
              </option>
            ))}
          </select>
          {selectedItem ? (
            <p className="mt-1.5 text-xs text-content-secondary">
              Stok tercatat saat ini:{" "}
              <span className="font-semibold text-content-secondary">
                {formatNumber(selectedItem.stock)} {selectedItem.unit}
              </span>
              {stockDiff !== null && Number.isInteger(parsedStock) ? (
                <>
                  {" "}
                  &rarr; selisih:{" "}
                  <span
                    className={`font-semibold ${
                      stockDiff === 0
                        ? "text-content-secondary"
                        : stockDiff > 0
                          ? "text-green-700"
                          : "text-red-600"
                    }`}
                  >
                    {stockDiff > 0 ? "+" : ""}
                    {formatNumber(stockDiff)} {selectedItem.unit}
                  </span>
                </>
              ) : null}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="adjust-stock" className={adminLabelClass}>
              Stok Fisik Baru <span className="text-red-500">*</span>
            </label>
            <input
              id="adjust-stock"
              type="number"
              min={0}
              step={1}
              value={newStock}
              onChange={(event) => setNewStock(event.target.value)}
              disabled={isPending}
              className={adminInputClass}
              placeholder="Hasil hitung fisik"
              required
            />
          </div>
          <div>
            <label htmlFor="adjust-date" className={adminLabelClass}>
              Tanggal <span className="text-red-500">*</span>
            </label>
            <input
              id="adjust-date"
              type="date"
              value={date}
              max={today}
              onChange={(event) => setDate(event.target.value)}
              disabled={isPending}
              className={adminInputClass}
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="adjust-reason" className={adminLabelClass}>
            Alasan Penyesuaian <span className="text-red-500">*</span>
          </label>
          <textarea
            id="adjust-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={2}
            maxLength={300}
            disabled={isPending}
            placeholder="mis. Hasil stock opname akhir bulan; barang rusak/hilang"
            className={`${adminInputClass} h-auto min-h-[72px] py-2.5`}
            required
          />
        </div>

        <div className="mt-1 flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className={adminBtnSecondary}
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isPending || items.length === 0}
            className={adminBtnPrimary}
          >
            {isPending ? (
              <>
                <span
                  aria-hidden="true"
                  className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
                Menyimpan...
              </>
            ) : (
              <>
                <IconAdjustmentsHorizontal size={17} stroke={2} aria-hidden="true" />
                Simpan Penyesuaian
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
