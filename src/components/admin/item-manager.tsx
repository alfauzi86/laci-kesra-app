"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Modal, Tooltip } from "@idds/react";
import {
  IconAlertCircle,
  IconArrowDownLeft,
  IconArrowUpRight,
  IconEdit,
  IconFileDownload,
  IconFileSpreadsheet,
  IconLoader2,
  IconPackage,
  IconPlus,
  IconPower,
  IconTrash,
  IconUpload,
} from "@tabler/icons-react";
import type {
  AdminCategory,
  AdminItemRow,
  AdminUnit,
  ItemSelectOption,
} from "@/lib/admin/queries/inventory";
import {
  createItem,
  createStockMovement,
  deleteItem,
  importItemsFromFile,
  setItemActive,
  updateItem,
  type ImportItemsResult,
} from "@/lib/admin/inventory-actions";
import { formatNumber } from "@/lib/admin/shared";
import { getStockStatus } from "@/lib/inventory/status";
import { useActionToast } from "@/components/providers/use-action-toast";
import {
  adminBtnDangerSolid,
  adminBtnIcon,
  adminBtnIconDanger,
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
  | { kind: "import" }
  | null;

type ItemManagerProps = {
  items: AdminItemRow[];
  categories: AdminCategory[];
  units: AdminUnit[];
  itemOptions: ItemSelectOption[];
  today: string;
  readOnly?: boolean;
};

export function ItemManager({
  items,
  categories,
  units,
  itemOptions,
  today,
  readOnly = false,
}: ItemManagerProps) {
  const router = useRouter();
  const notify = useActionToast();
  const [modal, setModal] = useState<ModalState>(null);
  const [isPending, startTransition] = useTransition();
  const [pendingRowId, setPendingRowId] = useState<string | null>(null);

  function handleSaved(message: string) {
    setModal(null);
    notify.success(message);
    router.refresh();
  }

  function runRowAction(
    item: AdminItemRow,
    action: () => Promise<{ ok: boolean; message?: string }>,
  ) {
    if (isPending) return;

    setPendingRowId(item.id);

    startTransition(async () => {
      try {
        const result = await action();

        if (result.ok) {
          notify.success(result.message ?? "Perubahan berhasil disimpan.");
          router.refresh();
        } else {
          notify.error(result.message ?? "Perubahan gagal disimpan.");
        }
      } catch {
        notify.error("Terjadi kesalahan. Periksa koneksi lalu coba lagi.");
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
      <div className="border-b border-stroke-primary px-4 py-3.5 sm:px-5">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
          {!readOnly ? (
            <>
              <button
                type="button"
                onClick={() => setModal({ kind: "item", item: null })}
                className={`${adminBtnPrimary} w-full`}
                aria-label="Tambah barang"
              >
                <IconPlus size={16} stroke={1.25} aria-hidden="true" />
                Tambah Item
              </button>
              <button
                type="button"
                onClick={() => setModal({ kind: "movement", type: "IN" })}
                className={`${adminBtnSecondary} w-full`}
              >
                <IconArrowDownLeft size={16} stroke={1.25} aria-hidden="true" className="text-green-600" />
                Barang masuk
              </button>
              <button
                type="button"
                onClick={() => setModal({ kind: "movement", type: "OUT" })}
                className={`${adminBtnSecondary} w-full`}
              >
                <IconArrowUpRight size={16} stroke={1.25} aria-hidden="true" className="text-blue-600" />
                Barang keluar
              </button>
              <button
                type="button"
                onClick={() => setModal({ kind: "import" })}
                className={`${adminBtnSecondary} w-full`}
              >
                <IconUpload size={16} stroke={1.25} aria-hidden="true" className="text-green-600" />
                Impor barang
              </button>
            </>
          ) : null}
          <a
            href="/api/admin/master/export"
            className={`${adminBtnSecondary} w-full`}
            download
            aria-label="Ekspor data master"
            title="Ekspor data master"
          >
            <IconFileSpreadsheet size={16} stroke={1.25} aria-hidden="true" className="text-green-600" />
            Ekspor data
          </a>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <p className="text-sm font-semibold text-content-primary">
            Barang tidak ditemukan
          </p>
          <p className="mt-1 text-xs text-content-secondary">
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
                <th scope="col" className={`${adminThClass} text-right`}>Stok</th>
                <th scope="col" className={adminThClass}>Status</th>
                <th scope="col" className={adminThClass}>Keadaan</th>
                {!readOnly ? (
                  <th scope="col" className={`${adminThClass} text-right`}>Aksi</th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const stockStatus = getStockStatus(item.stock, item.minimumStock);
                const rowBusy = isPending && pendingRowId === item.id;

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors hover:bg-background-secondary ${!item.active ? "bg-background-secondary" : ""}`}
                  >
                    <td className={adminTdClass}>
                      <span className="inline-flex rounded-md border border-stroke-primary bg-background-secondary px-2 py-1 tabular-nums text-xs font-medium text-content-secondary">
                        {item.code}
                      </span>
                      <p className="mt-1.5 text-sm font-semibold text-content-primary">
                        {item.name}
                      </p>
                    </td>
                    <td className={`${adminTdClass} whitespace-nowrap text-content-secondary`}>
                      {item.category.name}
                    </td>
                    <td className={`${adminTdClass} whitespace-nowrap text-right`}>
                      <span className="font-semibold text-content-primary tabular-nums">
                        {formatNumber(item.stock)}
                      </span>{" "}
                      <span className="text-xs text-content-secondary">{item.unit}</span>
                      <p className="mt-0.5 text-xs text-content-secondary">
                        Min. {formatNumber(item.minimumStock)} {item.unit}
                      </p>
                    </td>
                    <td className={adminTdClass}>
                      <StockStatusBadge status={stockStatus} />
                    </td>
                    <td className={adminTdClass}>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                          item.active
                            ? "bg-green-50 text-green-700 ring-green-200"
                            : "bg-background-tertiary text-content-secondary ring-stroke-primary"
                        }`}
                      >
                        {item.active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    {!readOnly ? (
                      <td className={`${adminTdClass} text-right`}>
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <Tooltip title="Edit barang" placement="top">
                            <button
                              type="button"
                              onClick={() => setModal({ kind: "item", item })}
                              disabled={isPending}
                              aria-label="Edit barang"
                              className={adminBtnIcon}
                            >
                              <IconEdit size={14} stroke={1.25} aria-hidden="true" />
                            </button>
                          </Tooltip>
                          <Tooltip
                            title={
                              rowBusy
                                ? "Memproses perubahan status"
                                : item.active
                                  ? "Nonaktifkan barang"
                                  : "Aktifkan barang"
                            }
                            placement="top"
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleActive(item)}
                              disabled={isPending}
                              aria-label={
                                rowBusy
                                  ? "Memproses perubahan status barang"
                                  : item.active
                                    ? "Nonaktifkan barang"
                                    : "Aktifkan barang"
                              }
                              className={adminBtnIcon}
                            >
                              {rowBusy ? (
                                <IconLoader2
                                  size={14}
                                  stroke={1.25}
                                  aria-hidden="true"
                                  className="animate-spin"
                                />
                              ) : (
                                <IconPower size={14} stroke={1.25} aria-hidden="true" />
                              )}
                            </button>
                          </Tooltip>
                          <Tooltip title="Hapus barang" placement="top">
                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              disabled={isPending}
                              aria-label="Hapus barang"
                              className={adminBtnIconDanger}
                            >
                              <IconTrash size={14} stroke={1.25} aria-hidden="true" />
                            </button>
                          </Tooltip>
                        </div>
                      </td>
                    ) : null}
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
          units={units}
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

      {modal?.kind === "import" ? (
        <ImportModal
          onClose={() => {
            setModal(null);
            router.refresh();
          }}
          onImported={(message) => notify.success(message)}
        />
      ) : null}
    </>
  );
}

function ImportModal({
  onClose,
  onImported,
}: {
  onClose: () => void;
  onImported: (message: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportItemsResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending || !file) return;

    const formData = new FormData();
    formData.set("file", file);

    startTransition(async () => {
      try {
        const response = await importItemsFromFile(formData);
        setResult(response);

        if (response.ok) {
          onImported(response.message);
          if (!response.errors || response.errors.length === 0) {
            onClose();
          }
        }
      } catch {
        setResult({
          ok: false,
          message: "Terjadi kesalahan saat mengimpor. Periksa koneksi lalu coba lagi.",
        });
      }
    });
  }

  return (
    <Modal
      open
      onClose={() => {
        if (!isPending) onClose();
      }}
      title="Impor data barang"
      size="md"
      paddingBody="20px 24px"
      closeLabel="Tutup formulir impor barang"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-3 text-xs leading-relaxed text-blue-900">
          <p className="font-semibold">Format berkas CSV atau Excel (.xlsx)</p>
          <p className="mt-1">
            Header kolom: <code>kode</code>, <code>nama</code>,{" "}
            <code>kategori</code>, <code>satuan</code>,{" "}
            <code>stok_minimum</code>, <code>stok_awal</code> (opsional).
          </p>
          <p className="mt-1">
            Kode yang sudah ada akan diperbarui (nama, kategori, satuan, stok
            minimum). Kategori/satuan baru dibuat otomatis.
          </p>
          <a
            href="/api/admin/master/template"
            className="mt-2 inline-flex items-center gap-1.5 font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-800"
            download
          >
            <IconFileDownload size={14} stroke={1.25} aria-hidden="true" />
            Unduh template CSV
          </a>
        </div>

        <div>
          <label htmlFor="import-file" className={adminLabelClass}>
            Pilih berkas <span className="text-red-500">*</span>
          </label>
          <input
            id="import-file"
            type="file"
            accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setResult(null);
            }}
            disabled={isPending}
            className="block w-full rounded-lg border border-stroke-primary bg-surface px-3 py-2 text-sm text-content-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-blue-700 hover:border-stroke-secondary"
            required
          />
        </div>

        {result ? (
          <div
            role={result.ok ? "status" : "alert"}
            className={`rounded-xl border px-3.5 py-3 text-sm ${
              result.ok
                ? "border-yellow-200 bg-yellow-50 text-yellow-900"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <p className="font-semibold">{result.message}</p>
            {result.errors && result.errors.length > 0 ? (
              <ul className="mt-2 max-h-40 list-disc space-y-1 overflow-y-auto pl-5 text-xs leading-relaxed">
                {result.errors.slice(0, 30).map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
                {result.errors.length > 30 ? (
                  <li>dan {result.errors.length - 30} kesalahan lainnya.</li>
                ) : null}
              </ul>
            ) : null}
          </div>
        ) : null}

        <div className="mt-1 flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className={adminBtnSecondary}
          >
            {result?.ok ? "Selesai" : "Batal"}
          </button>
          <button
            type="submit"
            disabled={isPending || !file}
            className={adminBtnPrimary}
          >
            {isPending ? (
              <>
                <span
                  aria-hidden="true"
                  className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
                Mengimpor...
              </>
            ) : (
              <>
                <IconUpload size={16} stroke={1.25} aria-hidden="true" />
                Impor sekarang
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ItemFormModal({
  item,
  categories,
  units,
  onClose,
  onSaved,
}: {
  item: AdminItemRow | null;
  categories: AdminCategory[];
  units: AdminUnit[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const notify = useActionToast();
  const editing = item !== null;
  const [code, setCode] = useState(item?.code ?? "");
  const [name, setName] = useState(item?.name ?? "");
  const [categoryId, setCategoryId] = useState(
    item?.category.id ?? categories[0]?.id ?? "",
  );
  const [unitId, setUnitId] = useState(item?.unitId ?? units[0]?.id ?? "");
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
    const cleanUnitId = unitId.trim();
    const min = Number(minimumStock);
    const initial = Number(initialStock);

    if (!cleanCode || !cleanName || !cleanUnitId || !categoryId) {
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
              unitId: cleanUnitId,
              minimumStock: min,
            })
          : await createItem({
              code: cleanCode,
              name: cleanName,
              categoryId,
              unitId: cleanUnitId,
              minimumStock: min,
              initialStock: initial,
            });

        if (result.ok) {
          onSaved(result.message ?? "Barang berhasil disimpan.");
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
      title={editing ? "Edit barang" : "Tambah barang"}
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
            <IconAlertCircle size={20} stroke={1.5} aria-hidden="true" className="mt-0.5 shrink-0 text-red-500" />
            <p>{errorMessage}</p>
          </div>
        ) : null}

        {categories.length === 0 ? (
          <div className="rounded-xl border border-yellow-200 bg-yellow-50 px-3.5 py-3 text-sm text-yellow-800">
            Belum ada kategori.{" "}
            <Link href="/admin/kategori" className="font-semibold underline">
              Tambahkan kategori terlebih dahulu
            </Link>
            .
          </div>
        ) : null}

        {units.length === 0 ? (
          <div className="rounded-xl border border-yellow-200 bg-yellow-50 px-3.5 py-3 text-sm text-yellow-800">
            Belum ada satuan barang.{" "}
            <Link href="/admin/satuan" className="font-semibold underline">
              Tambahkan satuan terlebih dahulu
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
              className={`${adminInputClass} tabular-nums`}
              required
            />
          </div>
          <div>
            <label htmlFor="item-unit" className={adminLabelClass}>
              Satuan <span className="text-red-500">*</span>
            </label>
            <select
              id="item-unit"
              value={unitId}
              onChange={(event) => setUnitId(event.target.value)}
              disabled={isPending || units.length === 0}
              className={adminInputClass}
              required
            >
              {units.length === 0 ? (
                <option value="">Belum ada satuan</option>
              ) : null}
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.name}
                </option>
              ))}
            </select>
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
              <p className="mt-1 text-xs leading-relaxed text-content-secondary">
                Stok awal &gt; 0 otomatis dicatat sebagai barang masuk.
              </p>
            </div>
          ) : null}
        </div>

        {editing ? (
          <p className="rounded-xl bg-background-secondary px-3.5 py-2.5 text-xs leading-relaxed text-content-secondary">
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
            disabled={isPending || categories.length === 0 || units.length === 0}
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
                <IconPackage size={16} stroke={1.25} aria-hidden="true" />
                {editing ? "Simpan perubahan" : "Tambah barang"}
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
  const notify = useActionToast();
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
      title={isIncoming ? "Catat barang masuk" : "Catat barang keluar"}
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
            <IconAlertCircle size={20} stroke={1.5} aria-hidden="true" className="mt-0.5 shrink-0 text-red-500" />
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
            <p className="mt-1.5 text-xs text-content-secondary">
              Stok saat ini:{" "}
              <span className="font-semibold text-content-secondary">
                {formatNumber(selectedItem.stock)} {selectedItem.unit}
              </span>
              {previewStock !== null ? (
                <>
                  {" "}
                  &rarr; setelah transaksi:{" "}
                  <span
                    className={`font-semibold ${
                      previewStock < 0 ? "text-red-600" : "text-content-secondary"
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
                  <IconArrowDownLeft size={16} stroke={1.25} aria-hidden="true" />
                ) : (
                  <IconArrowUpRight size={16} stroke={1.25} aria-hidden="true" />
                )}
                {isIncoming ? "Simpan barang masuk" : "Simpan barang keluar"}
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
