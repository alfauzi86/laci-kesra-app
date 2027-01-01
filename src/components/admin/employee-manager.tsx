"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Modal, useConfirmation } from "@idds/react";
import {
  IconAlertCircle,
  IconEdit,
  IconPlus,
  IconPower,
  IconTrash,
  IconUserPlus,
  IconUsers,
} from "@tabler/icons-react";
import type { EmployeeRow } from "@/lib/admin/queries/inventory";
import {
  createEmployee,
  deleteEmployee,
  setEmployeeActive,
  updateEmployee,
} from "@/lib/admin/employee-actions";
import { formatDateId } from "@/lib/admin/shared";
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

type ModalState = { mode: "create" } | { mode: "edit"; employee: EmployeeRow } | null;

export function EmployeeManager({
  employees,
  readOnly = false,
}: {
  employees: EmployeeRow[];
  readOnly?: boolean;
}) {
  const router = useRouter();
  const notify = useActionToast();
  const { confirm } = useConfirmation();
  const [modal, setModal] = useState<ModalState>(null);
  const [isPending, startTransition] = useTransition();
  const [pendingRowId, setPendingRowId] = useState<string | null>(null);

  function handleSaved(message: string) {
    setModal(null);
    notify.success(message);
    router.refresh();
  }

  function runRowAction(
    employee: EmployeeRow,
    action: () => Promise<{ ok: boolean; message?: string }>,
  ) {
    if (isPending) return;
    setPendingRowId(employee.id);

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

  async function handleToggle(employee: EmployeeRow) {
    if (isPending) return;

    const nextActive = !employee.active;
    const confirmed = await confirm({
      title: nextActive ? "Aktifkan Kembali Pegawai?" : "Nonaktifkan Pegawai?",
      message: nextActive
        ? `Aktifkan kembali ${employee.name}? Nama akan muncul di formulir permintaan.`
        : `Nonaktifkan ${employee.name}? Nama tidak akan muncul di formulir permintaan baru.`,
      confirmText: nextActive ? "Aktifkan" : "Nonaktifkan",
      cancelText: "Batal",
      confirmClassName: nextActive
        ? "bg-blue-500 text-white hover:bg-blue-600"
        : "bg-red-600 text-white hover:bg-red-700",
    });

    if (!confirmed) return;

    runRowAction(employee, () =>
      setEmployeeActive({ id: employee.id, active: nextActive }),
    );
  }

  function handleDelete(employee: EmployeeRow) {
    if (
      !window.confirm(
        `Hapus pegawai ${employee.name}? Permintaan lama tetap menyimpan nama pegawai tersebut sebagai riwayat.`,
      )
    ) {
      return;
    }

    runRowAction(employee, () => deleteEmployee({ id: employee.id }));
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-stroke-primary px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
          >
            <IconUsers size={20} stroke={1.9} />
          </span>
          <h2 className="text-base font-bold text-content-primary">
            Manajemen Pegawai
          </h2>
        </div>
        {!readOnly ? (
          <button
            type="button"
            onClick={() => setModal({ mode: "create" })}
            className={adminBtnPrimary}
          >
            <IconPlus size={17} stroke={2.2} aria-hidden="true" />
            Tambah Pegawai
          </button>
        ) : null}
      </div>

      {employees.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <p className="text-sm font-semibold text-content-primary">
            Belum ada data pegawai
          </p>
          <p className="mt-1 text-xs text-content-secondary">
            Tambahkan pegawai agar namanya dapat dipilih pada permintaan.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className={adminTableClass}>
            <caption className="sr-only">
              Daftar pegawai beserta status dan aksi pengelolaan
            </caption>
            <thead>
              <tr>
                <th scope="col" className={adminThClass}>Nama Pegawai</th>
                <th scope="col" className={adminThClass}>Status</th>
                <th scope="col" className={adminThClass}>Terdaftar</th>
                {!readOnly ? (
                  <th scope="col" className={`${adminThClass} text-right`}>Aksi</th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => {
                const rowBusy = isPending && pendingRowId === employee.id;

                return (
                  <tr key={employee.id} className="transition-colors hover:bg-blue-50/30">
                    <td className={`${adminTdClass} font-semibold text-content-primary`}>
                      {employee.name}
                    </td>
                    <td className={adminTdClass}>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                          employee.active
                            ? "bg-green-50 text-green-700 ring-green-200"
                            : "bg-background-tertiary text-content-secondary ring-stroke-primary"
                        }`}
                      >
                        {employee.active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className={`${adminTdClass} whitespace-nowrap text-content-secondary`}>
                      {formatDateId(employee.createdAt)}
                    </td>
                    {!readOnly ? (
                      <td className={`${adminTdClass} text-right`}>
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setModal({ mode: "edit", employee })}
                            disabled={isPending}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-stroke-primary bg-surface px-2.5 text-xs font-semibold text-content-secondary hover:border-stroke-secondary hover:bg-background-secondary disabled:opacity-50"
                          >
                            <IconEdit size={14} stroke={2} aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggle(employee)}
                            disabled={isPending}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-stroke-primary bg-surface px-2.5 text-xs font-semibold text-content-secondary hover:border-stroke-secondary hover:bg-background-secondary disabled:opacity-50"
                          >
                            <IconPower size={14} stroke={2} aria-hidden="true" />
                            {rowBusy ? "Proses..." : employee.active ? "Nonaktifkan" : "Aktifkan"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(employee)}
                            disabled={isPending}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-surface px-2.5 text-xs font-semibold text-red-700 hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
                          >
                            <IconTrash size={14} stroke={2} aria-hidden="true" />
                            Hapus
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
        <EmployeeFormModal
          key={modal.mode === "edit" ? modal.employee.id : "create"}
          employee={modal.mode === "edit" ? modal.employee : null}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      ) : null}
    </>
  );
}

function EmployeeFormModal({
  employee,
  onClose,
  onSaved,
}: {
  employee: EmployeeRow | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const notify = useActionToast();
  const editing = employee !== null;
  const [name, setName] = useState(employee?.name ?? "");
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
      setErrorMessage("Nama pegawai wajib diisi.");
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      try {
        const result = editing
          ? await updateEmployee({ id: employee.id, name: trimmed })
          : await createEmployee({ name: trimmed });

        if (result.ok) {
          onSaved(result.message ?? "Data pegawai berhasil disimpan.");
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
      title={editing ? "Edit Pegawai" : "Tambah Pegawai"}
      size="sm"
      paddingBody="20px 24px"
      closeLabel="Tutup formulir pegawai"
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
          <label htmlFor="employee-name" className={adminLabelClass}>
            Nama Pegawai <span className="text-red-500">*</span>
          </label>
          <input
            id="employee-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={isPending}
            maxLength={100}
            placeholder="Nama lengkap pegawai"
            className={adminInputClass}
            required
            autoFocus
          />
          {editing ? (
            <p className="mt-1.5 text-xs leading-relaxed text-content-secondary">
              Perubahan nama berlaku untuk formulir dan permintaan baru.
              Permintaan lama tetap mencatat nama sebelumnya.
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
                <IconUserPlus size={17} stroke={2} aria-hidden="true" />
                {editing ? "Simpan Perubahan" : "Tambah Pegawai"}
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
