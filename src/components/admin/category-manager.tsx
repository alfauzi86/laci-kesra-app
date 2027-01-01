"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@idds/react";
import {
  IconAlertCircle,
  IconCategory,
  IconEdit,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import type { AdminCategory } from "@/lib/admin/queries/inventory";
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/lib/admin/inventory-actions";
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

type ModalState = { mode: "create" } | { mode: "edit"; category: AdminCategory } | null;

export function CategoryManager({
  categories,
  readOnly = false,
}: {
  categories: AdminCategory[];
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

  function handleDelete(category: AdminCategory) {
    if (
      !window.confirm(
        `Hapus kategori ${category.name}? Kategori yang masih dipakai barang tidak dapat dihapus.`,
      )
    ) {
      return;
    }

    if (isPending) return;
    setPendingRowId(category.id);

    startTransition(async () => {
      try {
        const result = await deleteCategory({ id: category.id });

        if (result.ok) {
          notify.success(result.message ?? "Kategori dihapus.");
          router.refresh();
        } else {
          notify.error(
            result.message ?? "Kategori gagal dihapus.",
          );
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
            <IconCategory size={20} stroke={1.9} />
          </span>
          <h2 className="text-base font-bold text-content-primary">
            Manajemen Kategori
          </h2>
        </div>
        {!readOnly ? (
          <button
            type="button"
            onClick={() => setModal({ mode: "create" })}
            className={adminBtnPrimary}
          >
            <IconPlus size={17} stroke={2.2} aria-hidden="true" />
            Tambah Kategori
          </button>
        ) : null}
      </div>

      {categories.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <p className="text-sm font-semibold text-content-primary">
            Belum ada kategori
          </p>
          <p className="mt-1 text-xs text-content-secondary">
            Tambahkan kategori pertama untuk mulai mengelompokkan barang.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className={adminTableClass}>
            <caption className="sr-only">
              Daftar kategori barang beserta jumlah barang dan aksi
            </caption>
            <thead>
              <tr>
                <th scope="col" className={adminThClass}>Nama Kategori</th>
                <th scope="col" className={adminThClass}>Slug</th>
                <th scope="col" className={adminThClass}>Jumlah Barang</th>
                {!readOnly ? (
                  <th scope="col" className={`${adminThClass} text-right`}>Aksi</th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => {
                const rowBusy = isPending && pendingRowId === category.id;

                return (
                  <tr key={category.id} className="transition-colors hover:bg-blue-50/30">
                    <td className={`${adminTdClass} font-semibold text-content-primary`}>
                      {category.name}
                    </td>
                    <td className={`${adminTdClass} tabular-nums text-xs text-content-secondary`}>
                      {category.slug}
                    </td>
                    <td className={`${adminTdClass} text-content-secondary`}>
                      {category.itemCount} barang
                      <span className="ml-1 text-xs text-content-tertiary">
                        ({category.activeItemCount} aktif)
                      </span>
                    </td>
                    {!readOnly ? (
                      <td className={`${adminTdClass} text-right`}>
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setModal({ mode: "edit", category })}
                            disabled={isPending}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-stroke-primary bg-surface px-2.5 text-xs font-semibold text-content-secondary hover:border-stroke-secondary hover:bg-background-secondary disabled:opacity-50"
                          >
                            <IconEdit size={14} stroke={2} aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(category)}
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
        <CategoryFormModal
          key={modal.mode === "edit" ? modal.category.id : "create"}
          category={modal.mode === "edit" ? modal.category : null}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      ) : null}
    </>
  );
}

function CategoryFormModal({
  category,
  onClose,
  onSaved,
}: {
  category: AdminCategory | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const notify = useActionToast();
  const editing = category !== null;
  const [name, setName] = useState(category?.name ?? "");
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
      setErrorMessage("Nama kategori wajib diisi.");
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      try {
        const result = editing
          ? await updateCategory({ id: category.id, name: trimmed })
          : await createCategory({ name: trimmed });

        if (result.ok) {
          onSaved(result.message ?? "Kategori berhasil disimpan.");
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
      title={editing ? "Edit Kategori" : "Tambah Kategori"}
      size="sm"
      paddingBody="20px 24px"
      closeLabel="Tutup formulir kategori"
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
          <label htmlFor="category-name" className={adminLabelClass}>
            Nama Kategori <span className="text-red-500">*</span>
          </label>
          <input
            id="category-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={isPending}
            maxLength={80}
            placeholder="mis. Alat Kebersihan"
            className={adminInputClass}
            required
            autoFocus
          />
          {editing ? (
            <p className="mt-1.5 text-xs text-content-secondary">
              Slug <span className="tabular-nums">{category.slug}</span> tetap
              dipertahankan agar tautan filter yang ada tidak berubah.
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
                <IconCategory size={17} stroke={2} aria-hidden="true" />
                {editing ? "Simpan Perubahan" : "Tambah Kategori"}
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
