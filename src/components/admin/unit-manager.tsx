"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@idds/react";
import {
  IconAlertCircle,
  IconEdit,
  IconPlus,
  IconRulerMeasure,
  IconTrash,
} from "@tabler/icons-react";
import type { AdminUnit } from "@/lib/admin/queries/inventory";
import {
  createUnit,
  deleteUnit,
  updateUnit,
} from "@/lib/admin/unit-actions";
import { useActionToast } from "@/components/providers/use-action-toast";
import {
  adminBtnPrimary,
  adminBtnSecondary,
  adminInputClass,
  adminLabelClass,
  adminTableClass,
  adminTdClass,
  adminThClass,
} from "./styles";

type ModalState = { mode: "create" } | { mode: "edit"; unit: AdminUnit } | null;

export function UnitManager({
  units,
  readOnly = false,
}: {
  units: AdminUnit[];
  readOnly?: boolean;
}) {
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

  function handleDelete(unit: AdminUnit) {
    if (
      !window.confirm(
        `Hapus satuan ${unit.name}? Satuan yang masih dipakai barang tidak dapat dihapus.`,
      )
    ) {
      return;
    }

    if (isPending) return;
    setPendingRowId(unit.id);

    startTransition(async () => {
      try {
        const result = await deleteUnit({ id: unit.id });

        if (result.ok) {
          notify.success(result.message ?? "Satuan dihapus.");
          router.refresh();
        } else {
          notify.error(result.message ?? "Satuan gagal dihapus.");
        }
      } catch {
        notify.error("Terjadi kesalahan. Periksa koneksi lalu coba lagi.");
      } finally {
        setPendingRowId(null);
      }
    });
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-stroke-primary px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
          >
            <IconRulerMeasure size={20} stroke={1.9} />
          </span>
          <h2 className="text-base font-bold text-content-primary">
            Manajemen Satuan
          </h2>
        </div>
        {!readOnly ? (
          <button
            type="button"
            onClick={() => setModal({ mode: "create" })}
            className={adminBtnPrimary}
          >
            <IconPlus size={17} stroke={2.2} aria-hidden="true" />
            Tambah Satuan
          </button>
        ) : null}
      </div>

      {units.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <p className="text-sm font-semibold text-content-primary">
            Belum ada satuan
          </p>
          <p className="mt-1 text-xs text-content-secondary">
            Tambahkan satuan pertama untuk mulai menentukan satuan barang.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className={adminTableClass}>
            <caption className="sr-only">
              Daftar satuan barang beserta jumlah barang dan aksi
            </caption>
            <thead>
              <tr>
                <th scope="col" className={adminThClass}>Nama Satuan</th>
                <th scope="col" className={adminThClass}>Jumlah Barang</th>
                {!readOnly ? (
                  <th scope="col" className={`${adminThClass} text-right`}>Aksi</th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {units.map((unit) => {
                const rowBusy = isPending && pendingRowId === unit.id;

                return (
                  <tr key={unit.id} className="transition-colors hover:bg-blue-50/30">
                    <td className={`${adminTdClass} font-semibold text-content-primary`}>
                      {unit.name}
                    </td>
                    <td className={`${adminTdClass} text-content-secondary`}>
                      {unit.itemCount} barang
                    </td>
                    {!readOnly ? (
                      <td className={`${adminTdClass} text-right`}>
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setModal({ mode: "edit", unit })}
                            disabled={isPending}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-stroke-primary bg-surface px-2.5 text-xs font-semibold text-content-secondary hover:border-stroke-secondary hover:bg-background-secondary disabled:opacity-50"
                          >
                            <IconEdit size={14} stroke={2} aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(unit)}
                            disabled={isPending}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-surface px-2.5 text-xs font-semibold text-red-700 hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
                          >
                            <IconTrash size={14} stroke={2} aria-hidden="true" />
                            {rowBusy ? "Proses..." : "Hapus"}
                          </button>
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

      {modal ? (
        <UnitFormModal
          key={modal.mode === "edit" ? modal.unit.id : "create"}
          unit={modal.mode === "edit" ? modal.unit : null}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      ) : null}
    </>
  );
}

function UnitFormModal({
  unit,
  onClose,
  onSaved,
}: {
  unit: AdminUnit | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const notify = useActionToast();
  const editing = unit !== null;
  const [name, setName] = useState(unit?.name ?? "");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleClose() {
    if (isPending) return;
    onClose();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMessage("Nama satuan wajib diisi.");
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      try {
        const result = editing
          ? await updateUnit({ id: unit.id, name: trimmed })
          : await createUnit({ name: trimmed });

        if (result.ok) {
          onSaved(result.message ?? "Satuan berhasil disimpan.");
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
      title={editing ? "Edit Satuan" : "Tambah Satuan"}
      size="sm"
      paddingBody="20px 24px"
      closeLabel="Tutup formulir satuan"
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
          <label htmlFor="unit-name" className={adminLabelClass}>
            Nama Satuan <span className="text-red-500">*</span>
          </label>
          <input
            id="unit-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={isPending}
            maxLength={30}
            placeholder="mis. Pcs"
            className={adminInputClass}
            required
            autoFocus
          />
          {editing ? (
            <p className="mt-1.5 text-xs text-content-secondary">
              Perubahan nama satuan akan diterapkan pada barang yang
              menggunakannya.
            </p>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className={adminBtnSecondary}
          >
            Batal
          </button>
          <button type="submit" disabled={isPending} className={adminBtnPrimary}>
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
                <IconRulerMeasure size={17} stroke={2} aria-hidden="true" />
                {editing ? "Simpan Perubahan" : "Tambah Satuan"}
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
