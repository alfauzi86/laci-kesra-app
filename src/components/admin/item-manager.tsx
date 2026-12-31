"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Modal } from "@idds/react";
import {
  IconAlertCircle,
  IconArrowDownLeft,
  IconArrowUpRight,
  IconCircleCheck,
  IconEdit,
  IconPackage,
  IconPlus,
  IconPower,
  IconTrash,
} from "@tabler/icons-react";
import type { AdminCategory, AdminItemRow, ItemSelectOption } from "@/lib/admin/queries/inventory";
import {
  createItem,
  createStockMovement,
  deleteItem,
  setItemActive,
  updateItem,
} from "@/lib/admin/inventory-actions";
import { formatNumber } from "@/lib/admin/shared";
import { getStockStatus } from "@/lib/inventory/status";
import {
  adminBtnDangerSolid,
  adminBtnPrimary,
  adminBtnSecondary,
  adminInputClass,
  adminLabelClass,
  adminTableClass,
  adminTdClass,
  adminThClass,
} from "./styles";
import { StockStatusBadge } from "../dashboard/stock-status-badge";

type ModalState =
  | { kind: "item"; item: AdminItemRow | null }
  | { kind: "movement"; type: "IN" | "OUT" }
  | null;

type Feedback = { type: "success" | "error"; message: string } | null;

type ItemManagerProps = {
  items: AdminItemRow[];
  categories: AdminCategory[];
  itemOptions: ItemSelectOption[];
  today: string;
};

export function ItemManager({
  items,
  categories,
  itemOptions,
  today,
}: ItemManagerProps) {
  const router = useRouter();
  const [modal, setModal] = useState<ModalState>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [isPending, startTransition] = useTransition();
  const [pendingRowId, setPendingRowId] = useState<string | null>(null);

  function handleSaved(message: string) {
    setModal(null);
    setFeedback({ type: "success", message });
    router.refresh();
  }

  function runRowAction(
    item: AdminItemRow,
    action: () => Promise<{ ok: boolean; message?: string }>,
  ) {
    if (isPending) return;

    setFeedback(null);
    setPendingRowId(item.id);

    startTransition(async () => {
      try {
        const result = await action();
        setFeedback({
          type: result.ok ? "success" : "error",
          message:
            result.message ??
            (result.ok ? "Perubahan berhasil disimpan." : "Perubahan gagal disimpan."),
        });

        if (result.ok) {
          router.refresh();
        }
      } catch {
        setFeedback({
          type: "error",
          message: "Terjadi kesalahan. Periksa koneksi lalu coba lagi.",
        });
      } finally {
        setPendingRowId(null);
      }
    });
  }

  function handleToggleActive(item: AdminItemRow) {
    const nextActive = !item.active;
    if (
      !window.confirm(
        nextActive
          ? `Aktifkan kembali ${item.name}? Barang akan tampil di dashboard dan formulir permintaan.`
          : `Nonaktifkan ${item.name}? Barang tidak akan tampil di dashboard dan formulir permintaan, tetapi riwayatnya tetap tersimpan.`,
      )
    ) {
      return;
    }

    runRowAction(item, () => setItemActive({ id: item.id, active: nextActive }));
  }

  function handleDelete(item: AdminItemRow) {
    if (
      !window.confirm(
        `Hapus ${item.name}? Barang yang memiliki riwayat permintaan atau stok tidak dapat dihapus dan harus dinonaktifkan.`,
      )
    ) {
      return;
    }

    runRowAction(item, () => deleteItem({ id: item.id }));
  }

  return (
    <>
      <div className="flex flex-col gap-3 border-b border-neutral-200/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setModal({ kind: "item", item: null })}
            className={adminBtnPrimary}
          >
            <IconPlus size={17} stroke={2.2} aria-hidden="true" />
            Tambah Barang
          </button>
          <button
            type="button"
            onClick={() => setModal({ kind: "movement", type: "IN" })}
            className={adminBtnSecondary}
          >
            <IconArrowDownLeft size={17} stroke={2.2} aria-hidden="true" className="text-green-600" />
            Barang Masuk
          </button>
          <button
            type="button"
            onClick={() => setModal({ kind: "movement", type: "OUT" })}
            className={adminBtnSecondary}
          >
            <IconArrowUpRight size={17} stroke={2.2} aria-hidden="true" className="text-blue-600" />
            Barang Keluar
          </button>
        </div>
        <p className="text-xs text-neutral-500">
          Stok hanya berubah melalui transaksi masuk/keluar dan persetujuan
          permintaan.
        </p>
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`mx-4 mt-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm sm:mx-5 ${
            feedback.type === "success"
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.type === "success" ? (
            <IconCircleCheck size={18} stroke={2} aria-hidden="true" className="mt-0.5 shrink-0 text-green-600" />
          ) : (
            <IconAlertCircle size={18} stroke={2} aria-hidden="true" className="mt-0.5 shrink-0 text-red-500" />
          )}
          <p className="leading-relaxed">{feedback.message}</p>
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <p className="text-sm font-semibold text-neutral-800">
            Barang tidak ditemukan
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            Ubah filter atau tambahkan barang baru.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className={adminTableClass}>
            <caption className="sr-only">
              Daftar barang persediaan dengan aksi pengelolaan admin
            </caption>
            <thead>
              <tr>
                <th scope="col" className={adminThClass}>Barang</th>
                <th scope="col" className={adminThClass}>Kategori</th>
                <th scope="col" className={adminThClass}>Stok</th>
                <th scope="col" className={adminThClass}>Status</th>
                <th scope="col" className={adminThClass}>Keadaan</th>
                <th scope="col" className={`${adminThClass} text-right`}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const stockStatus = getStockStatus(item.stock, item.minimumStock);
                const rowBusy = isPending && pendingRowId === item.id;

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors hover:bg-blue-50/30 ${!item.active ? "bg-neutral-50/60" : ""}`}
                  >
                    <td className={adminTdClass}>
                      <span className="inline-flex rounded-md border border-neutral-200/70 bg-neutral-50 px-2 py-1 font-mono text-[11px] font-medium text-neutral-700">
                        {item.code}
                      </span>
                      <p className="mt-1.5 text-sm font-semibold text-neutral-900">
                        {item.name}
                      </p>
                    </td>
                    <td className={`${adminTdClass} whitespace-nowrap text-neutral-600`}>
                      {item.category.name}
                    </td>
                    <td className={`${adminTdClass} whitespace-nowrap`}>
                      <span className="font-semibold text-neutral-900 tabular-nums">
                        {formatNumber(item.stock)}
                      </span>{" "}
                      <span className="text-xs text-neutral-500">{item.unit}</span>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        Min. {formatNumber(item.minimumStock)} {item.unit}
                      </p>
                    </td>
                    <td className={adminTdClass}>
                      <StockStatusBadge status={stockStatus} />
                    </td>
                    <td className={adminTdClass}>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
                          item.active
                            ? "bg-green-50 text-green-700 ring-green-200"
                            : "bg-neutral-100 text-neutral-600 ring-neutral-200"
                        }`}
                      >
                        {item.active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className={`${adminTdClass} text-right`}>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setModal({ kind: "item", item })}
                          disabled={isPending}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-200 bg-surface px-2.5 text-xs font-semibold text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50 disabled:opacity-50"
                        >
                          <IconEdit size={14} stroke={2} aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(item)}
                          disabled={isPending}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-200 bg-surface px-2.5 text-xs font-semibold text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50 disabled:opacity-50"
                        >
                          <IconPower size={14} stroke={2} aria-hidden="true" />
                          {rowBusy ? "Proses..." : item.active ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          disabled={isPending}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-surface px-2.5 text-xs font-semibold text-red-700 hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
                        >
                          <IconTrash size={14} stroke={2} aria-hidden="true" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modal?.kind === "item" ? (
        <ItemFormModal
          key={modal.item?.id ?? "baru"}
          item={modal.item}
          categories={categories}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      ) : null}

      {modal?.kind === "movement" ? (
        <MovementModal
          key={modal.type}
          type={modal.type}
          items={itemOptions}
          today={today}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      ) : null}
    </>
  );
}

function ItemFormModal({
  item,
  categories,
  onClose,
  onSaved,
}: {
  item: AdminItemRow | null;
  categories: AdminCategory[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const editing = item !== null;
  const [code, setCode] = useState(item?.code ?? "");
  const [name, setName] = useState(item?.name ?? "");
  const [categoryId, setCategoryId] = useState(
    item?.category.id ?? categories[0]?.id ?? "",
  );
  const [unit, setUnit] = useState(item?.unit ?? "");
  const [minimumStock, setMinimumStock] = useState(
    item ? String(item.minimumStock) : "0",
  );
  const [initialStock, setInitialStock] = useState("0");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleClose() {
    if (isPending) return;
    onClose();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending) return;

    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();
    const cleanUnit = unit.trim();
    const min = Number(minimumStock);
    const initial = Number(initialStock);

    if (!cleanCode || !cleanName || !cleanUnit || !categoryId) {
      setErrorMessage("Lengkapi kode, nama, kategori, dan satuan barang.");
      return;
    }

    if (!Number.isInteger(min) || min < 0) {
      setErrorMessage("Stok minimum harus bilangan bulat 0 atau lebih.");
      return;
    }

    if (!editing && (!Number.isInteger(initial) || initial < 0)) {
      setErrorMessage("Stok awal harus bilangan bulat 0 atau lebih.");
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      try {
        const result = editing
          ? await updateItem({
              id: item.id,
              code: cleanCode,
              name: cleanName,
              categoryId,
              unit: cleanUnit,
              minimumStock: min,
            })
          : await createItem({
              code: cleanCode,
              name: cleanName,
              categoryId,
              unit: cleanUnit,
              minimumStock: min,
              initialStock: initial,
            });

        if (result.ok) {
          onSaved(result.message ?? "Barang berhasil disimpan.");
          return;
        }

        setErrorMessage(result.message);
      } catch {
        setErrorMessage("Terjadi kesalahan. Periksa koneksi lalu coba lagi.");
      }
    });
  }

  return (
    <Modal
      open
      onClose={handleClose}
      title={editing ? "Edit Barang" : "Tambah Barang"}
      size="md"
      paddingBody="20px 24px"
      closeLabel="Tutup formulir barang"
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

        {categories.length === 0 ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800">
            Belum ada kategori.{" "}
            <Link href="/admin/kategori" className="font-semibold underline">
              Tambahkan kategori terlebih dahulu
            </Link>
            .
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="item-code" className={adminLabelClass}>
              Kode Barang <span className="text-red-500">*</span>
            </label>
            <input
              id="item-code"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              disabled={isPending}
              maxLength={30}
              placeholder="mis. ATK-013"
              className={`${adminInputClass} font-mono`}
              required
            />
          </div>
          <div>
            <label htmlFor="item-unit" className={adminLabelClass}>
              Satuan <span className="text-red-500">*</span>
            </label>
            <input
              id="item-unit"
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
              disabled={isPending}
              maxLength={30}
              placeholder="mis. rim, buah, box"
              className={adminInputClass}
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="item-name" className={adminLabelClass}>
            Nama Barang <span className="text-red-500">*</span>
          </label>
          <input
            id="item-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={isPending}
            maxLength={120}
            placeholder="Nama lengkap barang"
            className={adminInputClass}
            required
          />
        </div>

        <div>
          <label htmlFor="item-category" className={adminLabelClass}>
            Kategori <span className="text-red-500">*</span>
          </label>
          <select
            id="item-category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            disabled={isPending || categories.length === 0}
            className={adminInputClass}
            required
          >
            {categories.length === 0 ? (
              <option value="">Belum ada kategori</option>
            ) : null}
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="item-minimum" className={adminLabelClass}>
              Stok Minimum
            </label>
            <input
              id="item-minimum"
              type="number"
              min={0}
              step={1}
              value={minimumStock}
              onChange={(event) => setMinimumStock(event.target.value)}
              disabled={isPending}
              className={adminInputClass}
            />
          </div>
          {!editing ? (
            <div>
              <label htmlFor="item-initial" className={adminLabelClass}>
                Stok Awal
              </label>
              <input
                id="item-initial"
                type="number"
                min={0}
                step={1}
                value={initialStock}
                onChange={(event) => setInitialStock(event.target.value)}
                disabled={isPending}
                className={adminInputClass}
              />
              <p className="mt-1 text-[11px] leading-relaxed text-neutral-500">
                Stok awal &gt; 0 otomatis dicatat sebagai barang masuk.
              </p>
            </div>
          ) : null}
        </div>

        {editing ? (
          <p className="rounded-xl bg-neutral-50 px-3.5 py-2.5 text-xs leading-relaxed text-neutral-500">
            Jumlah stok tidak diubah dari formulir ini. Gunakan transaksi
            barang masuk/keluar untuk menyesuaikan stok.
          </p>
        ) : null}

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
            disabled={isPending || categories.length === 0}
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
                <IconPackage size={17} stroke={2} aria-hidden="true" />
                {editing ? "Simpan Perubahan" : "Tambah Barang"}
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function MovementModal({
  type,
  items,
  today,
  onClose,
  onSaved,
}: {
  type: "IN" | "OUT";
  items: ItemSelectOption[];
  today: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [itemId, setItemId] = useState(items[0]?.id ?? "");
  const [quantity, setQuantity] = useState("1");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isIncoming = type === "IN";

  const selectedItem = items.find((item) => item.id === itemId) ?? null;
  const parsedQuantity = Number(quantity);
  const previewStock =
    selectedItem && Number.isInteger(parsedQuantity) && parsedQuantity > 0
      ? isIncoming
        ? selectedItem.stock + parsedQuantity
        : selectedItem.stock - parsedQuantity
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

    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      setErrorMessage("Jumlah harus bilangan bulat minimal 1.");
      return;
    }

    if (!date) {
      setErrorMessage("Tanggal transaksi wajib diisi.");
      return;
    }

    if (date > today) {
      setErrorMessage("Tanggal transaksi tidak boleh melebihi hari ini.");
      return;
    }

    if (!isIncoming && selectedItem && parsedQuantity > selectedItem.stock) {
      setErrorMessage(
        `Stok ${selectedItem.name} tidak mencukupi. Tersedia ${selectedItem.stock} ${selectedItem.unit}.`,
      );
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      try {
        const result = await createStockMovement({
          itemId,
          type,
          quantity: parsedQuantity,
          date,
          note,
        });

        if (result.ok) {
          onSaved(result.message ?? "Transaksi stok berhasil disimpan.");
          return;
        }

        setErrorMessage(result.message);
      } catch {
        setErrorMessage("Terjadi kesalahan. Periksa koneksi lalu coba lagi.");
      }
    });
  }

  return (
    <Modal
      open
      onClose={handleClose}
      title={isIncoming ? "Catat Barang Masuk" : "Catat Barang Keluar"}
      size="md"
      paddingBody="20px 24px"
      closeLabel="Tutup formulir transaksi stok"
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
          <label htmlFor="movement-item" className={adminLabelClass}>
            Barang <span className="text-red-500">*</span>
          </label>
          <select
            id="movement-item"
            value={itemId}
            onChange={(event) => setItemId(event.target.value)}
            disabled={isPending || items.length === 0}
            className={adminInputClass}
            required
          >
            {items.length === 0 ? (
              <option value="">Belum ada barang</option>
            ) : null}
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.code} — {item.name} ({formatNumber(item.stock)} {item.unit})
                {!item.active ? " [nonaktif]" : ""}
              </option>
            ))}
          </select>
          {selectedItem ? (
            <p className="mt-1.5 text-xs text-neutral-500">
              Stok saat ini:{" "}
              <span className="font-semibold text-neutral-700">
                {formatNumber(selectedItem.stock)} {selectedItem.unit}
              </span>
              {previewStock !== null ? (
                <>
                  {" "}
                  &rarr; setelah transaksi:{" "}
                  <span
                    className={`font-semibold ${
                      previewStock < 0 ? "text-red-600" : "text-neutral-700"
                    }`}
                  >
                    {formatNumber(previewStock)} {selectedItem.unit}
                  </span>
                </>
              ) : null}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="movement-quantity" className={adminLabelClass}>
              Jumlah <span className="text-red-500">*</span>
            </label>
            <input
              id="movement-quantity"
              type="number"
              min={1}
              step={1}
              max={!isIncoming && selectedItem ? selectedItem.stock : undefined}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              disabled={isPending}
              className={adminInputClass}
              required
            />
          </div>
          <div>
            <label htmlFor="movement-date" className={adminLabelClass}>
              Tanggal <span className="text-red-500">*</span>
            </label>
            <input
              id="movement-date"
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
          <label htmlFor="movement-note" className={adminLabelClass}>
            Keterangan (opsional)
          </label>
          <textarea
            id="movement-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            maxLength={300}
            disabled={isPending}
            placeholder={
              isIncoming
                ? "mis. Pembelian bulanan dari rekanan"
                : "mis. Dipakai untuk kegiatan rapat"
            }
            className={`${adminInputClass} h-auto min-h-[72px] py-2.5`}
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
            className={isIncoming ? adminBtnPrimary : adminBtnDangerSolid}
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
                {isIncoming ? (
                  <IconArrowDownLeft size={17} stroke={2} aria-hidden="true" />
                ) : (
                  <IconArrowUpRight size={17} stroke={2} aria-hidden="true" />
                )}
                {isIncoming ? "Simpan Barang Masuk" : "Simpan Barang Keluar"}
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
