"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DatePicker, TextField } from "@idds/react";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconChevronDown,
  IconCircleCheck,
  IconDeviceFloppy,
  IconPlus,
  IconRefresh,
  IconShoppingCartPlus,
} from "@tabler/icons-react";
import { cn } from "@/lib/cn";
import { previewNomorPermintaan, createPermintaan } from "@/lib/permintaan/actions";
import { useActionToast } from "@/components/providers/use-action-toast";
import {
  formatIsoToDisplay,
  isValidIsoDate,
  parseDisplayToIso,
} from "@/lib/permintaan/date";
import {
  MAX_NAMA_PEGAWAI_LENGTH,
  type CreatePermintaanFieldErrors,
  type PermintaanCategory,
  type PermintaanItemOption,
} from "@/lib/permintaan/types";
import { ItemPickerDialog } from "./item-picker-dialog";
import { PermintaanItemList } from "./permintaan-item-list";

type DraftItem = {
  itemId: string;
  jumlah: number;
};

type PermintaanFormProps = {
  initialNomor: string;
  today: string;
  categories: PermintaanCategory[];
  items: PermintaanItemOption[];
  pegawai: string[];
};

export function PermintaanForm({
  initialNomor,
  today,
  categories,
  items,
  pegawai,
}: PermintaanFormProps) {
  const router = useRouter();
  const { success: showSuccessToast } = useActionToast();
  const [nomor, setNomor] = useState(initialNomor);
  const [maxTanggal, setMaxTanggal] = useState(today);
  const [tanggal, setTanggal] = useState(today);
  const [namaPegawai, setNamaPegawai] = useState("");
  const [draftItems, setDraftItems] = useState<DraftItem[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<CreatePermintaanFieldErrors>(
    {},
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedNomor, setSavedNomor] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const nomorRequestRef = useRef(0);
  const skipInitialNomorPreviewRef = useRef(true);

  // Perbarui pratinjau nomor saat tanggal berubah (mis. memilih periode
  // bulan sebelumnya atau kembali ke hari ini) tanpa membiarkan respons lama
  // menimpa respons terbaru. Render awal sudah memakai nomor dari server.
  useEffect(() => {
    if (skipInitialNomorPreviewRef.current) {
      skipInitialNomorPreviewRef.current = false;
      return;
    }

    if (!tanggal || !isValidIsoDate(tanggal) || tanggal > maxTanggal) {
      return;
    }

    const requestId = nomorRequestRef.current + 1;
    nomorRequestRef.current = requestId;
    let cancelled = false;

    void previewNomorPermintaan({ tanggal }).then((result) => {
      if (cancelled || nomorRequestRef.current !== requestId) {
        return;
      }

      if (result.ok) {
        setNomor(result.nomor);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [tanggal, maxTanggal]);

  const itemById = useMemo(
    () => new Map(items.map((item) => [item.id, item])),
    [items],
  );

  const rows = useMemo(
    () =>
      draftItems.flatMap((draft) => {
        const item = itemById.get(draft.itemId);
        return item ? [{ item, jumlah: draft.jumlah }] : [];
      }),
    [draftItems, itemById],
  );

  const selectedItemIds = useMemo(
    () => new Set(draftItems.map((draft) => draft.itemId)),
    [draftItems],
  );

  const totalJumlah = rows.reduce((total, row) => total + row.jumlah, 0);

  function clearItemsError() {
    setFieldErrors((previous) =>
      previous.items ? { ...previous, items: undefined } : previous,
    );
  }

  function handleTanggalChange(value: string | string[]) {
    const display = typeof value === "string" ? value : "";

    if (!display) {
      setTanggal("");
      setFieldErrors((previous) => ({
        ...previous,
        tanggal: "Tanggal permintaan wajib diisi.",
      }));
      return;
    }

    const iso = parseDisplayToIso(display);

    if (!iso) {
      return;
    }

    setTanggal(iso);
    setFieldErrors((previous) => ({
      ...previous,
      tanggal:
        iso > maxTanggal
          ? "Tanggal permintaan tidak boleh melebihi hari ini."
          : undefined,
    }));
  }

  function handleNamaPegawaiChange(value: string) {
    setNamaPegawai(value);
    setFieldErrors((previous) =>
      previous.namaPegawai
        ? { ...previous, namaPegawai: undefined }
        : previous,
    );
  }

  function handleAddItem(itemId: string) {
    const item = itemById.get(itemId);

    if (!item || item.stock <= 0) {
      return;
    }

    clearItemsError();
    setDraftItems((previous) =>
      previous.some((draft) => draft.itemId === itemId)
        ? previous
        : [...previous, { itemId, jumlah: 1 }],
    );
  }

  function handleJumlahChange(itemId: string, jumlah: number) {
    const item = itemById.get(itemId);

    if (!item) {
      return;
    }

    const maxJumlah = Math.max(1, item.stock);
    const nextJumlah = Math.min(Math.max(1, jumlah), maxJumlah);

    clearItemsError();
    setDraftItems((previous) =>
      previous.map((draft) =>
        draft.itemId === itemId ? { ...draft, jumlah: nextJumlah } : draft,
      ),
    );
  }

  function handleRemoveItem(itemId: string) {
    clearItemsError();
    setDraftItems((previous) =>
      previous.filter((draft) => draft.itemId !== itemId),
    );
  }

  function handleReset() {
    if (isPending) {
      return;
    }

    setTanggal(maxTanggal);
    setNamaPegawai("");
    setDraftItems([]);
    setPickerOpen(false);
    setFieldErrors({});
    setErrorMessage(null);
  }

  function handleCancel() {
    if (isPending) {
      return;
    }

    setPickerOpen(false);
    router.push("/");
  }

  function validate(): CreatePermintaanFieldErrors {
    const errors: CreatePermintaanFieldErrors = {};

    if (!tanggal) {
      errors.tanggal = "Tanggal permintaan wajib diisi.";
    } else if (tanggal > maxTanggal) {
      errors.tanggal = "Tanggal permintaan tidak boleh melebihi hari ini.";
    }

    const nama = namaPegawai.trim();

    if (!nama) {
      errors.namaPegawai = "Nama pegawai wajib diisi.";
    } else if (nama.length > MAX_NAMA_PEGAWAI_LENGTH) {
      errors.namaPegawai = `Nama pegawai maksimal ${MAX_NAMA_PEGAWAI_LENGTH} karakter.`;
    }

    if (draftItems.length === 0) {
      errors.items = "Tambahkan minimal satu barang ke daftar permintaan.";
    } else {
      for (const draft of draftItems) {
        const item = itemById.get(draft.itemId);

        if (!item) {
          errors.items =
            "Ada barang yang tidak valid. Hapus lalu tambahkan ulang.";
          break;
        }

        if (draft.jumlah > item.stock) {
          errors.items = `Jumlah ${item.name} melebihi sisa stok (${item.stock} ${item.unit}).`;
          break;
        }
      }
    }

    return errors;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const errors = validate();

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMessage("Periksa kembali data permintaan.");
      return;
    }

    setFieldErrors({});
    setErrorMessage(null);
    setPickerOpen(false);

    const payload = {
      nomor,
      tanggal,
      namaPegawai: namaPegawai.trim(),
      items: draftItems,
    };

    startTransition(async () => {
      try {
        const result = await createPermintaan(payload);

        if (result.ok) {
          setNomor(result.nextNomor);
          setMaxTanggal(result.today);
          setTanggal(result.today);
          setNamaPegawai("");
          setDraftItems([]);
          setFieldErrors({});
          setErrorMessage(null);
          showSuccessToast(
            `Permintaan ${result.savedNomor} berhasil dikirim.`,
          );
          setSavedNomor(result.savedNomor);
          return;
        }

        setFieldErrors(result.fieldErrors);
        setErrorMessage(result.message);
      } catch {
        setErrorMessage(
          "Permintaan gagal disimpan. Periksa koneksi lalu coba lagi.",
        );
      }
    });
  }

  return (
    <section className="rounded-2xl border border-neutral-200/80 bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-label="Formulir permintaan barang"
        aria-busy={isPending}
      >
        <div className="border-b border-neutral-200/80 px-4 py-5 sm:px-5 lg:px-6">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
            >
              <IconShoppingCartPlus size={20} stroke={1.9} />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900 sm:text-lg">
                Formulir Permintaan Barang
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-neutral-500 sm:text-sm">
                Lengkapi data permintaan, tambahkan barang yang dibutuhkan,
                lalu simpan.
              </p>
            </div>
          </div>
        </div>

        <div className="px-4 py-5 sm:px-5 lg:px-6">
          {savedNomor ? (
            <div
              role="status"
              aria-live="polite"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 px-3.5 py-3 text-sm text-green-800"
            >
              <IconCircleCheck
                size={18}
                stroke={2}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-green-600"
              />
              <p className="leading-relaxed">
                Permintaan {savedNomor} berhasil disimpan.{" "}
                <Link
                  href={`/permintaan?nomor=${encodeURIComponent(savedNomor)}`}
                  className="font-semibold underline underline-offset-2 hover:text-green-900"
                >
                  Lacak atau ubah permintaan
                </Link>
              </p>
            </div>
          ) : null}

          {errorMessage ? (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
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

          <div className="grid gap-4 md:grid-cols-3">
            <TextField
              id="nomor-permintaan"
              label="Nomor Permintaan"
              value={nomor}
              onChange={() => {}}
              readOnly
              showClearButton={false}
              helperText="Dibuat otomatis oleh sistem dan tidak dapat diubah."
              className="permintaan-readonly"
            />

            <div>
              <DatePicker
                id="tanggal-permintaan"
                label="Tanggal Permintaan"
                mode="single"
                selected={tanggal ? formatIsoToDisplay(tanggal) : ""}
                onChange={handleTanggalChange}
                dateFormat="dd/MM/yyyy"
                placeholder="Pilih tanggal"
                disabledDateAfter={formatIsoToDisplay(maxTanggal)}
                triggerWidth="100%"
                className="permintaan-tanggal"
                required
              />
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                Maksimal hari ini ({formatIsoToDisplay(maxTanggal)}, WIB).
              </p>
              {fieldErrors.tanggal ? (
                <p
                  role="alert"
                  className="mt-1 text-xs font-medium text-red-600"
                >
                  {fieldErrors.tanggal}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="nama-pegawai"
                className="mb-2 block text-sm font-medium text-neutral-800"
              >
                Nama Pegawai
                <span className="ml-0.5 text-red-500" aria-hidden="true">
                  *
                </span>
              </label>
              <div className="relative">
                <select
                  id="nama-pegawai"
                  value={namaPegawai}
                  onChange={(event) =>
                    handleNamaPegawaiChange(event.target.value)
                  }
                  required
                  aria-invalid={fieldErrors.namaPegawai ? true : undefined}
                  aria-describedby={
                    fieldErrors.namaPegawai ? "nama-pegawai-error" : undefined
                  }
                  className={cn(
                    "h-11 w-full appearance-none rounded-[10px] border bg-surface pl-3.5 pr-9 text-sm font-medium shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-colors focus:outline-none focus:ring-4",
                    namaPegawai ? "text-neutral-800" : "text-neutral-400",
                    fieldErrors.namaPegawai
                      ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
                      : "border-neutral-200 hover:border-neutral-300 focus:border-blue-500 focus:ring-blue-500/15",
                  )}
                >
                  <option value="" disabled>
                    {pegawai.length > 0
                      ? "Pilih nama pegawai"
                      : "Belum ada pegawai aktif"}
                  </option>
                  {pegawai.map((nama) => (
                    <option key={nama} value={nama}>
                      {nama}
                    </option>
                  ))}
                </select>
                <IconChevronDown
                  size={17}
                  stroke={2}
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute right-3 top-1/2 -translate-y-1/2",
                    fieldErrors.namaPegawai
                      ? "text-red-500"
                      : "text-neutral-500",
                  )}
                />
              </div>
              {fieldErrors.namaPegawai ? (
                <p
                  id="nama-pegawai-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-red-600"
                >
                  {fieldErrors.namaPegawai}
                </p>
              ) : pegawai.length === 0 ? (
                <p className="mt-1 text-xs font-medium text-amber-700">
                  Admin perlu menambahkan atau mengaktifkan pegawai terlebih
                  dahulu.
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-6 border-t border-neutral-200/80 pt-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold tracking-[-0.01em] text-neutral-900 sm:text-base">
                    Daftar Permintaan
                  </h3>
                  {rows.length > 0 ? (
                    <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-inset ring-blue-200">
                      {rows.length} barang &middot; {totalJumlah} unit
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-neutral-500 sm:text-sm">
                  Barang yang ditambahkan akan tampil di sini. Jumlah tiap
                  barang minimal 1 dan tidak boleh melebihi sisa stok.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                disabled={isPending}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[10px] bg-blue-500 px-4 text-sm font-semibold text-white shadow-[0_2px_6px_rgba(9,104,246,0.24)] transition-colors hover:bg-blue-600 dark:hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <IconPlus size={17} stroke={2.2} aria-hidden="true" />
                Tambah Barang
              </button>
            </div>

            {fieldErrors.items ? (
              <p
                role="alert"
                className="mt-3 flex items-start gap-1.5 text-xs font-medium text-red-600"
              >
                <IconAlertCircle
                  size={15}
                  stroke={2}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0"
                />
                {fieldErrors.items}
              </p>
            ) : null}

            <div className="mt-4 overflow-hidden rounded-xl border border-neutral-200/80">
              {rows.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
                  <span
                    aria-hidden="true"
                    className="grid size-12 place-items-center rounded-2xl bg-blue-50 text-blue-500 ring-8 ring-blue-50/50"
                  >
                    <IconShoppingCartPlus size={22} stroke={1.8} />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-neutral-800">
                    Belum ada barang yang diminta
                  </p>
                  <p className="mt-1 max-w-sm text-xs leading-relaxed text-neutral-500">
                    Klik tombol &ldquo;Tambah Barang&rdquo; untuk memilih
                    barang dari daftar persediaan.
                  </p>
                </div>
              ) : (
                <PermintaanItemList
                  rows={rows}
                  disabled={isPending}
                  onJumlahChange={handleJumlahChange}
                  onRemove={handleRemoveItem}
                />
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-neutral-200/80 bg-neutral-50/50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 lg:px-6">
          <p className="text-xs leading-relaxed text-neutral-500">
            Pastikan data dan jumlah barang sudah benar sebelum mengirim
            permintaan.
          </p>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={handleReset}
              disabled={isPending}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] border border-neutral-200 bg-surface px-4 text-sm font-semibold text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neutral-400/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <IconRefresh size={17} stroke={2} aria-hidden="true" />
              Reset
            </button>
            <button
              type="button"
              onClick={handleCancel}
              disabled={isPending}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] border border-neutral-200 bg-surface px-4 text-sm font-semibold text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neutral-400/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <IconArrowLeft size={17} stroke={2} aria-hidden="true" />
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-blue-500 px-5 text-sm font-semibold text-white shadow-[0_2px_8px_rgba(9,104,246,0.28)] transition-colors hover:bg-blue-600 dark:hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? (
                <span
                  aria-hidden="true"
                  className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
              ) : (
                <IconDeviceFloppy size={18} stroke={2} aria-hidden="true" />
              )}
              {isPending ? "Mengirim..." : "Kirim Permintaan"}
            </button>
          </div>
        </div>
      </form>

      <ItemPickerDialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        items={items}
        categories={categories}
        selectedItemIds={selectedItemIds}
        onAdd={handleAddItem}
      />
    </section>
  );
}
