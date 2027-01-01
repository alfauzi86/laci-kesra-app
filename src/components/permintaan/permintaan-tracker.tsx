"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import {
  IconAlertCircle,
  IconBan,
  IconCheck,
  IconClockHour4,
  IconEdit,
  IconPlus,
  IconSearch,
  IconUser,
  IconX,
} from "@tabler/icons-react";
import {
  cancelPermintaanByNomor,
  lacakPermintaan,
  updatePermintaanByNomor,
} from "@/lib/permintaan/actions";
import { formatIsoToDisplay } from "@/lib/permintaan/date";
import {
  MAX_NAMA_PEGAWAI_LENGTH,
  type CreatePermintaanFieldErrors,
  type LacakPermintaanData,
  type PermintaanCategory,
  type PermintaanItemOption,
} from "@/lib/permintaan/types";
import { formatDateId, formatDateTimeId, formatNumber } from "@/lib/admin/shared";
import { useActionToast } from "@/components/providers/use-action-toast";
import { ItemPickerDialog } from "./item-picker-dialog";
import { PermintaanItemList } from "./permintaan-item-list";

type DraftItem = { itemId: string; jumlah: number };

type PermintaanTrackerProps = {
  initialNomor?: string;
  today: string;
  categories: PermintaanCategory[];
  items: PermintaanItemOption[];
  pegawai: string[];
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: "Menunggu",
  PARTIAL: "Diproses sebagian",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  CANCELLED: "Dibatalkan",
};

const STATUS_CLASS: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  PARTIAL: "bg-blue-50 text-blue-700 ring-blue-200",
  APPROVED: "bg-green-50 text-green-700 ring-green-200",
  REJECTED: "bg-red-50 text-red-700 ring-red-200",
  CANCELLED: "bg-neutral-100 text-neutral-600 ring-neutral-200",
};

const ITEM_STATUS_LABEL: Record<string, string> = {
  PENDING: "Menunggu",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  UNFULFILLED: "Tidak terpenuhi",
};

function dateToIso(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(date));
}

export function PermintaanTracker({
  initialNomor = "",
  today,
  categories,
  items,
  pegawai,
}: PermintaanTrackerProps) {
  const notify = useActionToast();
  const [nomorInput, setNomorInput] = useState(initialNomor);
  const [result, setResult] = useState<LacakPermintaanData | null>(null);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);
  const [searchSuccess, setSearchSuccess] = useState<string | null>(null);
  const [isSearching, startSearch] = useTransition();

  const [editing, setEditing] = useState(false);
  const [editTanggal, setEditTanggal] = useState(today);
  const [editPegawai, setEditPegawai] = useState("");
  const [editItems, setEditItems] = useState<DraftItem[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editErrors, setEditErrors] = useState<CreatePermintaanFieldErrors>({});
  const [editMessage, setEditMessage] = useState<string | null>(null);
  const [editSuccess, setEditSuccess] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();
  const [isCancelling, startCancelling] = useTransition();

  const itemById = useMemo(
    () => new Map(items.map((item) => [item.id, item])),
    [items],
  );

  const editRows = useMemo(
    () =>
      editItems.flatMap((draft) => {
        const item = itemById.get(draft.itemId);
        return item ? [{ item, jumlah: draft.jumlah }] : [];
      }),
    [editItems, itemById],
  );

  const selectedItemIds = useMemo(
    () => new Set(editItems.map((draft) => draft.itemId)),
    [editItems],
  );

  function fetchTracking(nomor: string, onSuccess?: () => void) {
    startSearch(async () => {
      try {
        const response = await lacakPermintaan({ nomor });
        if (response.ok) {
          setResult(response.data);
          setSearchMessage(null);
          onSuccess?.();
          return;
        }
        setSearchMessage(response.message);
      } catch {
        setSearchMessage(
          "Terjadi kesalahan saat melacak. Periksa koneksi lalu coba lagi.",
        );
      }
    });
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSearching) return;

    const nomor = nomorInput.trim().toUpperCase();
    if (!nomor) {
      setSearchMessage("Masukkan nomor permintaan terlebih dahulu.");
      return;
    }

    setSearchMessage(null);
    setSearchSuccess(null);
    setEditing(false);
    fetchTracking(nomor);
  }

  function beginEdit(data: LacakPermintaanData) {
    setEditing(true);
    setEditSuccess(null);
    setEditMessage(null);
    setEditErrors({});
    setEditTanggal(dateToIso(data.tanggal));
    setEditPegawai(pegawai.includes(data.namaPegawai) ? data.namaPegawai : "");
    // Hanya barang yang masih tersedia di katalog aktif yang dapat diubah.
    setEditItems(
      data.items
        .filter((item) => itemById.has(item.itemId))
        .map((item) => ({ itemId: item.itemId, jumlah: item.jumlah })),
    );
  }

  function handleAddEditItem(itemId: string) {
    const item = itemById.get(itemId);
    if (!item || item.stock <= 0) return;
    setEditItems((previous) =>
      previous.some((draft) => draft.itemId === itemId)
        ? previous
        : [...previous, { itemId, jumlah: 1 }],
    );
  }

  function handleEditJumlah(itemId: string, jumlah: number) {
    const item = itemById.get(itemId);
    if (!item) return;
    const maxJumlah = Math.max(1, item.stock);
    const nextJumlah = Math.min(Math.max(1, jumlah), maxJumlah);
    setEditItems((previous) =>
      previous.map((draft) =>
        draft.itemId === itemId ? { ...draft, jumlah: nextJumlah } : draft,
      ),
    );
  }

  function handleRemoveEditItem(itemId: string) {
    setEditItems((previous) => previous.filter((draft) => draft.itemId !== itemId));
  }

  function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || !result) return;

    const errors: CreatePermintaanFieldErrors = {};
    if (!editTanggal) {
      errors.tanggal = "Tanggal permintaan wajib diisi.";
    } else if (editTanggal > today) {
      errors.tanggal = "Tanggal permintaan tidak boleh melebihi hari ini.";
    }
    if (!editPegawai) {
      errors.namaPegawai = "Nama pegawai wajib dipilih.";
    } else if (editPegawai.length > MAX_NAMA_PEGAWAI_LENGTH) {
      errors.namaPegawai = `Nama pegawai maksimal ${MAX_NAMA_PEGAWAI_LENGTH} karakter.`;
    }
    if (editItems.length === 0) {
      errors.items = "Tambahkan minimal satu barang ke daftar permintaan.";
    } else {
      for (const draft of editItems) {
        const item = itemById.get(draft.itemId);
        if (!item) {
          errors.items = "Ada barang yang tidak valid. Hapus lalu tambahkan ulang.";
          break;
        }
        if (draft.jumlah > item.stock) {
          errors.items = `Jumlah ${item.name} melebihi sisa stok (${item.stock} ${item.unit}).`;
          break;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      setEditMessage("Periksa kembali data permintaan.");
      return;
    }

    setEditErrors({});
    setEditMessage(null);

    startSaving(async () => {
      try {
        const response = await updatePermintaanByNomor({
          nomor: result.nomor,
          tanggal: editTanggal,
          namaPegawai: editPegawai,
          items: editItems,
        });

        if (response.ok) {
          setEditing(false);
          setEditSuccess(
            response.message ?? `Permintaan ${result.nomor} berhasil diperbarui.`,
          );
          notify.success(response.message ?? "Permintaan berhasil diperbarui.");
          fetchTracking(result.nomor);
          return;
        }

        setEditErrors(response.fieldErrors ?? {});
        setEditMessage(response.message);
      } catch {
        setEditMessage(
          "Permintaan gagal diperbarui. Periksa koneksi lalu coba lagi.",
        );
      }
    });
  }

  function handleCancel() {
    if (isCancelling || !result) return;
    if (
      !window.confirm(
        `Batalkan permintaan ${result.nomor}? Permintaan yang dibatalkan tidak dapat diubah lagi.`,
      )
    ) {
      return;
    }

    startCancelling(async () => {
      try {
        const response = await cancelPermintaanByNomor({ nomor: result.nomor });
        if (response.ok) {
          setEditing(false);
          setSearchSuccess(
            response.message ?? `Permintaan ${result.nomor} berhasil dibatalkan.`,
          );
          notify.success(response.message ?? "Permintaan berhasil dibatalkan.");
          fetchTracking(result.nomor);
          return;
        }
        setSearchMessage(response.message);
      } catch {
        setSearchMessage(
          "Permintaan gagal dibatalkan. Periksa koneksi lalu coba lagi.",
        );
      }
    });
  }

  return (
    <section className="rounded-2xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="border-b border-neutral-200/80 px-4 py-5 sm:px-5 lg:px-6">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
          >
            <IconSearch size={20} stroke={1.9} />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900 sm:text-lg">
              Lacak Permintaan
            </h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-neutral-500 sm:text-sm">
              Masukkan nomor permintaan untuk melihat status, mengubah, atau
              membatalkan permintaan selama statusnya masih menunggu.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSearch}
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          noValidate
        >
          <label htmlFor="lacak-nomor" className="sr-only">
            Nomor permintaan
          </label>
          <input
            id="lacak-nomor"
            value={nomorInput}
            onChange={(event) => setNomorInput(event.target.value)}
            placeholder="Contoh: PRM-202701-001"
            maxLength={30}
            disabled={isSearching}
            className="h-11 w-full rounded-[10px] border border-neutral-200 bg-white px-3.5 font-mono text-sm uppercase text-neutral-800 shadow-[0_1px_2px_rgba(16,24,40,0.04)] placeholder:normal-case placeholder:font-sans placeholder:text-neutral-400 hover:border-neutral-300 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/15 sm:max-w-md"
          />
          <button
            type="submit"
            disabled={isSearching}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-blue-500 px-5 text-sm font-semibold text-white shadow-[0_2px_8px_rgba(9,104,246,0.28)] transition-colors hover:bg-blue-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSearching ? (
              <span
                aria-hidden="true"
                className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
            ) : (
              <IconSearch size={17} stroke={2.2} aria-hidden="true" />
            )}
            {isSearching ? "Mencari..." : "Lacak"}
          </button>
        </form>

        {searchMessage ? (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
          >
            <IconAlertCircle
              size={18}
              stroke={2}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-red-500"
            />
            <p className="leading-relaxed">{searchMessage}</p>
          </div>
        ) : null}

        {searchSuccess ? (
          <div
            role="status"
            className="mt-3 flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 px-3.5 py-3 text-sm text-green-800"
          >
            <IconCheck
              size={18}
              stroke={2}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-green-600"
            />
            <p className="leading-relaxed">{searchSuccess}</p>
          </div>
        ) : null}
      </div>

      {result ? (
        <div className="space-y-4 px-4 py-5 sm:px-5 lg:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-sm font-bold text-neutral-900">
                  {result.nomor}
                </p>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                    STATUS_CLASS[result.status] ?? "bg-neutral-100 text-neutral-600 ring-neutral-200"
                  }`}
                >
                  {STATUS_LABEL[result.status] ?? result.status}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-500">
                <span className="inline-flex items-center gap-1.5">
                  <IconUser size={14} stroke={1.9} aria-hidden="true" />
                  {result.namaPegawai}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <IconClockHour4 size={14} stroke={1.9} aria-hidden="true" />
                  Diajukan {formatDateId(result.tanggal)}
                </span>
                {result.diputuskanAt ? (
                  <span>
                    Diputuskan {formatDateTimeId(result.diputuskanAt)} WIB
                  </span>
                ) : null}
              </div>
              {result.catatan ? (
                <p className="mt-2 rounded-lg bg-neutral-50 px-3 py-2 text-xs leading-relaxed text-neutral-600">
                  Catatan: {result.catatan}
                </p>
              ) : null}
            </div>

            {result.status === "PENDING" && !editing ? (
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => beginEdit(result)}
                  disabled={isCancelling}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50 disabled:opacity-60"
                >
                  <IconEdit size={15} stroke={2} aria-hidden="true" />
                  Ubah Permintaan
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isCancelling}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 hover:border-red-300 hover:bg-red-50 disabled:opacity-60"
                >
                  <IconBan size={15} stroke={2} aria-hidden="true" />
                  {isCancelling ? "Membatalkan..." : "Batalkan Permintaan"}
                </button>
              </div>
            ) : null}
          </div>

          {editSuccess ? (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 px-3.5 py-3 text-sm text-green-800"
            >
              <IconCheck
                size={18}
                stroke={2}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-green-600"
              />
              <p>{editSuccess}</p>
            </div>
          ) : null}

          {editing ? (
            <form
              onSubmit={handleSaveEdit}
              noValidate
              className="space-y-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-neutral-900">
                  Ubah Permintaan {result.nomor}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setEditMessage(null);
                    setEditErrors({});
                  }}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-500 hover:text-neutral-800"
                >
                  <IconX size={14} stroke={2} aria-hidden="true" />
                  Tutup
                </button>
              </div>

              {editMessage ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
                >
                  <IconAlertCircle
                    size={15}
                    stroke={2}
                    aria-hidden="true"
                    className="mt-0.5 shrink-0"
                  />
                  <p>{editMessage}</p>
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="edit-tanggal"
                    className="mb-1.5 block text-xs font-semibold text-neutral-700"
                  >
                    Tanggal Permintaan
                  </label>
                  <input
                    id="edit-tanggal"
                    type="date"
                    value={editTanggal}
                    max={today}
                    disabled={isSaving}
                    onChange={(event) => setEditTanggal(event.target.value)}
                    className="h-10 w-full rounded-[10px] border border-neutral-200 bg-white px-3 text-sm text-neutral-800 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/15"
                  />
                  <p className="mt-1 text-[11px] text-neutral-500">
                    Maksimal hari ini ({formatIsoToDisplay(today)}).
                  </p>
                  {editErrors.tanggal ? (
                    <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                      {editErrors.tanggal}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label
                    htmlFor="edit-pegawai"
                    className="mb-1.5 block text-xs font-semibold text-neutral-700"
                  >
                    Nama Pegawai
                  </label>
                  <select
                    id="edit-pegawai"
                    value={editPegawai}
                    disabled={isSaving}
                    onChange={(event) => setEditPegawai(event.target.value)}
                    className="h-10 w-full rounded-[10px] border border-neutral-200 bg-white px-3 text-sm text-neutral-800 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/15"
                  >
                    <option value="" disabled>
                      Pilih nama pegawai
                    </option>
                    {pegawai.map((nama) => (
                      <option key={nama} value={nama}>
                        {nama}
                      </option>
                    ))}
                  </select>
                  {editErrors.namaPegawai ? (
                    <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                      {editErrors.namaPegawai}
                    </p>
                  ) : null}
                </div>
              </div>

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-neutral-700">
                    Daftar Barang ({editRows.length} barang)
                  </p>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    disabled={isSaving}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-blue-500 px-3 text-xs font-semibold text-white hover:bg-blue-600 disabled:opacity-60"
                  >
                    <IconPlus size={14} stroke={2.2} aria-hidden="true" />
                    Tambah Barang
                  </button>
                </div>

                {editErrors.items ? (
                  <p role="alert" className="mb-2 text-xs font-medium text-red-600">
                    {editErrors.items}
                  </p>
                ) : null}

                <div className="overflow-hidden rounded-xl border border-neutral-200/80 bg-white">
                  {editRows.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-neutral-500">
                      Belum ada barang. Klik &ldquo;Tambah Barang&rdquo;.
                    </p>
                  ) : (
                    <PermintaanItemList
                      rows={editRows}
                      disabled={isSaving}
                      onJumlahChange={handleEditJumlah}
                      onRemove={handleRemoveEditItem}
                    />
                  )}
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  disabled={isSaving}
                  className="inline-flex h-10 items-center justify-center rounded-[10px] border border-neutral-200 bg-white px-4 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-60"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-blue-500 px-4 text-sm font-semibold text-white shadow-[0_2px_6px_rgba(9,104,246,0.24)] hover:bg-blue-600 disabled:opacity-60"
                >
                  {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          ) : null}

          <div className="overflow-x-auto rounded-xl border border-neutral-200/80">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm">
              <caption className="sr-only">
                Rincian barang dalam permintaan {result.nomor}
              </caption>
              <thead>
                <tr className="bg-neutral-50/80">
                  <th className="border-b border-neutral-200/80 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-500">
                    Barang
                  </th>
                  <th className="border-b border-neutral-200/80 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-500">
                    Diminta
                  </th>
                  <th className="border-b border-neutral-200/80 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-500">
                    Disetujui
                  </th>
                  <th className="border-b border-neutral-200/80 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-500">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((item) => (
                  <tr key={item.itemId} className="border-b border-neutral-100 last:border-b-0">
                    <td className="px-4 py-3">
                      <span className="font-mono text-[11px] text-neutral-500">
                        {item.code}
                      </span>
                      <p className="text-sm font-semibold text-neutral-900">
                        {item.name}
                      </p>
                      {item.catatan ? (
                        <p className="mt-0.5 text-xs italic text-neutral-500">
                          &ldquo;{item.catatan}&rdquo;
                        </p>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-neutral-700">
                      {formatNumber(item.jumlah)} {item.unit}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-neutral-700">
                      {formatNumber(item.jumlahDisetujui)} {item.unit}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-neutral-600">
                      {ITEM_STATUS_LABEL[item.status] ?? item.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <ItemPickerDialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        items={items}
        categories={categories}
        selectedItemIds={selectedItemIds}
        onAdd={handleAddEditItem}
      />
    </section>
  );
}
