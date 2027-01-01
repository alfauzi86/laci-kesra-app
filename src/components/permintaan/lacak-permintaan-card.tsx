"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { SelectDropdown, TextField } from "@idds/react";
import {
  IconAlertCircle,
  IconBan,
  IconCheck,
  IconClockHour4,
  IconEdit,
  IconFileSearch,
  IconPlus,
  IconSearch,
  IconUser,
  IconX,
} from "@tabler/icons-react";
import {
  PermintaanItemStatusBadge,
  PermintaanStatusBadge,
} from "@/components/admin/status-badge";
import {
  formatDateId,
  formatDateTimeId,
  formatNumber,
} from "@/lib/admin/shared";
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
import { ItemPickerDialog } from "./item-picker-dialog";
import { PermintaanItemList } from "./permintaan-item-list";

type DraftItem = { itemId: string; jumlah: number };

type LacakPermintaanCardProps = {
  initialNomor?: string;
  initialKode?: string;
  today: string;
  categories: PermintaanCategory[];
  items: PermintaanItemOption[];
  pegawai: string[];
};

function dateToIso(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(date));
}

export function LacakPermintaanCard({
  initialNomor = "",
  initialKode = "",
  today,
  categories,
  items,
  pegawai,
}: LacakPermintaanCardProps) {
  const [nomor, setNomor] = useState(initialNomor);
  const [data, setData] = useState<LacakPermintaanData | null>(null);
  const [kodeAkses, setKodeAkses] = useState(initialKode ?? "");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const initialTrackedRef = useRef(false);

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

  function fetchTracking(
    nomorBaru: string,
    kodeBaru: string,
    onSuccess?: () => void,
  ) {
    startTransition(async () => {
      try {
        const result = await lacakPermintaan({
          nomor: nomorBaru,
          kodeAkses: kodeBaru,
        });

        if (result.ok) {
          setData(result.data);
          setErrorMessage(null);
          onSuccess?.();
          return;
        }

        setData(null);
        setErrorMessage(result.message);
      } catch {
        setData(null);
        setErrorMessage(
          "Status permintaan gagal diambil. Periksa koneksi lalu coba lagi.",
        );
      }
    });
  }

  useEffect(() => {
    if (initialTrackedRef.current || !initialNomor || !initialKode) {
      return;
    }

    initialTrackedRef.current = true;
    fetchTracking(initialNomor, initialKode);
  }, [initialNomor, initialKode]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const cleanNomor = nomor.trim().toUpperCase();
    const cleanKode = kodeAkses.replace(/[^0-9a-fA-F]/g, "").toUpperCase();

    if (!cleanNomor) {
      setErrorMessage("Nomor permintaan wajib diisi.");
      setData(null);
      return;
    }

    if (!cleanKode) {
      setErrorMessage("Kode akses wajib diisi.");
      setData(null);
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setEditSuccess(null);
    setEditing(false);
    setNomor(cleanNomor);
    setKodeAkses(cleanKode);
    fetchTracking(cleanNomor, cleanKode);
  }

  function beginEdit(current: LacakPermintaanData) {
    setEditing(true);
    setEditSuccess(null);
    setEditMessage(null);
    setEditErrors({});
    setSuccessMessage(null);
    setEditTanggal(dateToIso(current.tanggal));
    setEditPegawai(pegawai.includes(current.namaPegawai) ? current.namaPegawai : "");
    setEditItems(
      current.items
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
    if (isSaving || !data) return;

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

    const nomorAktif = data.nomor;
    startSaving(async () => {
      try {
        const response = await updatePermintaanByNomor({
          nomor: nomorAktif,
          kodeAkses,
          tanggal: editTanggal,
          namaPegawai: editPegawai,
          items: editItems,
        });

        if (response.ok) {
          setEditing(false);
          setEditSuccess(
            response.message ?? `Permintaan ${nomorAktif} berhasil diperbarui.`,
          );
          fetchTracking(nomorAktif, kodeAkses);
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
    if (isCancelling || !data) return;
    if (
      !window.confirm(
        `Batalkan permintaan ${data.nomor}? Permintaan yang dibatalkan tidak dapat diubah lagi.`,
      )
    ) {
      return;
    }

    const nomorAktif = data.nomor;
    startCancelling(async () => {
      try {
        const response = await cancelPermintaanByNomor({
          nomor: nomorAktif,
          kodeAkses,
        });
        if (response.ok) {
          setEditing(false);
          setSuccessMessage(
            response.message ?? `Permintaan ${nomorAktif} berhasil dibatalkan.`,
          );
          fetchTracking(nomorAktif, kodeAkses);
          return;
        }
        setErrorMessage(response.message);
      } catch {
        setErrorMessage(
          "Permintaan gagal dibatalkan. Periksa koneksi lalu coba lagi.",
        );
      }
    });
  }

  return (
    <section className="rounded-xl border border-stroke-primary bg-surface">
      <div className="border-b border-stroke-primary px-4 py-5 sm:px-5 lg:px-6">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
          >
            <IconFileSearch size={20} stroke={1.9} />
          </span>
          <div>
            <h2 className="text-base font-bold text-content-primary sm:text-lg">
              Lacak Permintaan
            </h2>
          </div>
        </div>
      </div>

      <div className="px-4 py-5 sm:px-5 lg:px-6">
        <form
          onSubmit={handleSubmit}
          noValidate
          aria-label="Formulir pelacakan permintaan"
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="min-w-0 flex-1">
            <TextField
              id="lacak-nomor-permintaan"
              aria-label="Nomor Permintaan"
              value={nomor}
              onChange={(value) => {
                setNomor(value.toUpperCase());
                if (errorMessage) {
                  setErrorMessage(null);
                }
              }}
              placeholder="PRM-202701-001"
              maxLength={32}
              autoComplete="off"
              spellCheck={false}
              showClearButton
              onClear={() => {
                setNomor("");
                setErrorMessage(null);
              }}
              prefixIcon={
                <IconSearch
                  size={18}
                  stroke={1.9}
                  aria-hidden="true"
                  className="text-content-secondary"
                />
              }
            />
          </div>

          <div className="w-full sm:w-44">
            <TextField
              id="lacak-kode-akses"
              aria-label="Kode Akses"
              value={kodeAkses}
              onChange={(value) => {
                setKodeAkses(value.toUpperCase());
                if (errorMessage) {
                  setErrorMessage(null);
                }
              }}
              placeholder="Kode Akses"
              maxLength={12}
              autoComplete="off"
              spellCheck={false}
              showClearButton
              onClear={() => {
                setKodeAkses("");
                setErrorMessage(null);
              }}
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-500 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-600 dark:hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? (
              <span
                aria-hidden="true"
                className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
            ) : (
              <IconSearch size={17} stroke={2} aria-hidden="true" />
            )}
            {isPending ? "Mencari..." : "Lacak"}
          </button>
        </form>
        <p className="mt-2 text-xs text-content-secondary">
          Kode akses 8 karakter ditampilkan saat permintaan berhasil dikirim.
        </p>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
          >
            <IconAlertCircle
              size={18}
              stroke={2}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-red-500"
            />
            <p className="leading-relaxed">{errorMessage}</p>
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 px-3.5 py-3 text-sm text-green-800"
          >
            <IconCheck
              size={18}
              stroke={2}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-green-600"
            />
            <p className="leading-relaxed">{successMessage}</p>
          </div>
        ) : null}

        {editSuccess ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 px-3.5 py-3 text-sm text-green-800"
          >
            <IconCheck
              size={18}
              stroke={2}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-green-600"
            />
            <p className="leading-relaxed">{editSuccess}</p>
          </div>
        ) : null}

        {editing && data ? (
          <form
            onSubmit={handleSaveEdit}
            noValidate
            className="mt-5 space-y-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-content-primary">
                Ubah Permintaan {data.nomor}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setEditMessage(null);
                  setEditErrors({});
                }}
                disabled={isSaving}
                className="inline-flex items-center gap-1 text-xs font-semibold text-content-secondary hover:text-content-primary"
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
                  htmlFor="lacak-edit-tanggal"
                  className="mb-1.5 block text-xs font-semibold text-content-secondary"
                >
                  Tanggal Permintaan
                </label>
                <input
                  id="lacak-edit-tanggal"
                  type="date"
                  value={editTanggal}
                  max={today}
                  disabled={isSaving}
                  onChange={(event) => setEditTanggal(event.target.value)}
                  className="h-10 w-full rounded-lg border border-stroke-primary bg-surface px-3 text-sm text-content-primary focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/15"
                />
                <p className="mt-1 text-xs text-content-secondary">
                  Maksimal hari ini ({formatIsoToDisplay(today)}).
                </p>
                {editErrors.tanggal ? (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                    {editErrors.tanggal}
                  </p>
                ) : null}
              </div>
              <div>
                <SelectDropdown
                  label="Nama Pegawai"
                  options={pegawai.map((nama) => ({ label: nama, value: nama }))}
                  selected={editPegawai}
                  onSelect={(selectedValue) =>
                    setEditPegawai(
                      typeof selectedValue === "string" ? selectedValue : "",
                    )
                  }
                  placeholder="Pilih nama pegawai"
                  width="100%"
                  size="lg"
                  disabled={isSaving}
                  searchable
                />
                {editErrors.namaPegawai ? (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                    {editErrors.namaPegawai}
                  </p>
                ) : null}
              </div>
            </div>

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-content-secondary">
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

              <div className="overflow-hidden rounded-xl border border-stroke-primary bg-surface">
                {editRows.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-content-secondary">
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
                className="inline-flex h-10 items-center justify-center rounded-lg border border-stroke-primary bg-surface px-4 text-sm font-semibold text-content-secondary hover:bg-background-secondary disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-500 px-4 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-60"
              >
                {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        ) : null}

        {data ? (
          <div className="mt-5 overflow-hidden rounded-xl border border-stroke-primary">
            <div className="border-b border-stroke-primary bg-background-secondary/70 px-4 py-4 sm:px-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="tabular-nums text-sm font-bold text-content-primary">
                      {data.nomor}
                    </p>
                    <PermintaanStatusBadge status={data.status} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-content-secondary sm:text-sm">
                    <span className="inline-flex items-center gap-1.5">
                      <IconUser size={15} stroke={1.9} aria-hidden="true" />
                      {data.namaPegawai}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <IconClockHour4 size={15} stroke={1.9} aria-hidden="true" />
                      Diajukan {formatDateId(data.tanggal)}
                    </span>
                  </div>
                  {data.diputuskanAt ? (
                    <p className="mt-2 text-xs text-content-secondary">
                      Diputuskan {formatDateTimeId(data.diputuskanAt)} WIB
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-content-secondary">
                      Belum seluruh barang diputuskan
                    </p>
                  )}
                </div>

                {data.status === "PENDING" && !editing ? (
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => beginEdit(data)}
                      disabled={isCancelling}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stroke-primary bg-surface px-3 text-xs font-semibold text-content-secondary hover:border-stroke-secondary hover:bg-background-secondary disabled:opacity-60"
                    >
                      <IconEdit size={15} stroke={2} aria-hidden="true" />
                      Ubah Permintaan
                    </button>
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={isCancelling}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-surface px-3 text-xs font-semibold text-red-700 hover:border-red-300 hover:bg-red-50 disabled:opacity-60"
                    >
                      <IconBan size={15} stroke={2} aria-hidden="true" />
                      {isCancelling ? "Membatalkan..." : "Batalkan Permintaan"}
                    </button>
                  </div>
                ) : null}
              </div>

              {data.catatan ? (
                <div className="mt-3 rounded-lg border border-stroke-primary bg-surface px-3 py-2.5 text-xs leading-relaxed text-content-secondary">
                  <p className="text-xs font-semibold text-content-secondary">
                    Catatan keputusan
                  </p>
                  <p className="mt-1">{data.catatan}</p>
                </div>
              ) : null}
            </div>

            <ul
              aria-label="Rincian barang permintaan"
              className="divide-y divide-neutral-100"
            >
              {data.items.map((item) => (
                <li
                  key={`${item.code}-${item.name}`}
                  className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-md border border-stroke-primary bg-background-secondary px-2 py-0.5 tabular-nums text-xs font-medium text-content-secondary">
                        {item.code}
                      </span>
                      <p className="text-sm font-semibold text-content-primary">
                        {item.name}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-content-secondary">
                      Diminta {formatNumber(item.jumlah)} {item.unit}
                      {item.status === "APPROVED"
                        ? ` · Disetujui ${formatNumber(item.jumlahDisetujui)} ${item.unit}`
                        : ""}
                    </p>
                    {item.catatan ? (
                      <p className="mt-1 max-w-xl text-xs italic leading-relaxed text-content-secondary">
                        &ldquo;{item.catatan}&rdquo;
                      </p>
                    ) : null}
                  </div>

                  <PermintaanItemStatusBadge
                    status={item.status}
                    className="shrink-0 self-start"
                  />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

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
