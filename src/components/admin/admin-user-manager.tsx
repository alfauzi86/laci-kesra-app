"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  IconCheck,
  IconKey,
  IconPlus,
  IconPower,
  IconTrash,
  IconUserCog,
} from "@tabler/icons-react";
import type { AdminUserRow } from "@/lib/admin/queries/admins";
import {
  createAdminUser,
  deleteAdminUser,
  resetAdminUserPassword,
  setAdminUserActive,
  updateAdminUser,
} from "@/lib/admin/admin-user-actions";
import {
  ADMIN_ROLES,
  ADMIN_ROLE_DESCRIPTION,
  ADMIN_ROLE_LABEL,
  type AdminRoleValue,
} from "@/lib/auth/roles";
import { formatDateTimeId } from "@/lib/admin/shared";
import { useActionToast } from "@/components/providers/use-action-toast";
import {
  adminBtnDanger,
  adminBtnPrimary,
  adminBtnSmall,
  adminCardClass,
  adminInputClass,
  adminLabelClass,
  adminTableClass,
  adminTdClass,
  adminThClass,
} from "./styles";

type AdminUserManagerProps = {
  users: AdminUserRow[];
  currentUserId: string | null;
};

export function AdminUserManager({
  users,
  currentUserId,
}: AdminUserManagerProps) {
  const router = useRouter();
  const notify = useActionToast();
  const [isPending, startTransition] = useTransition();

  // Form tambah akun
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AdminRoleValue>("ADMIN");
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});

  // State ubah akun
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<AdminRoleValue>("ADMIN");

  // State reset sandi
  const [resetId, setResetId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");

  function refresh() {
    router.refresh();
  }

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    startTransition(async () => {
      try {
        const result = await createAdminUser({ username, name, password, role });

        if (result.ok) {
          notify.success(result.message ?? "Akun admin berhasil dibuat.");
          setUsername("");
          setName("");
          setPassword("");
          setRole("ADMIN");
          setCreateErrors({});
          refresh();
          return;
        }

        setCreateErrors(result.fieldErrors ?? {});
        notify.error(result.message);
      } catch {
        notify.error("Akun admin gagal dibuat. Periksa koneksi lalu coba lagi.");
      }
    });
  }

  function handleUpdate(id: string) {
    if (isPending) return;

    startTransition(async () => {
      try {
        const result = await updateAdminUser({ id, name: editName, role: editRole });

        if (result.ok) {
          notify.success(result.message ?? "Akun admin diperbarui.");
          setEditingId(null);
          refresh();
          return;
        }

        notify.error(result.message);
      } catch {
        notify.error("Akun admin gagal diperbarui.");
      }
    });
  }

  function handleToggleActive(user: AdminUserRow) {
    if (isPending) return;
    const nextActive = !user.active;

    if (!nextActive && !window.confirm(`Nonaktifkan akun ${user.username}?`)) {
      return;
    }

    startTransition(async () => {
      try {
        const result = await setAdminUserActive({ id: user.id, active: nextActive });
        if (result.ok) {
          notify.success(result.message ?? "Status akun diperbarui.");
          refresh();
          return;
        }
        notify.error(result.message);
      } catch {
        notify.error("Status akun gagal diubah.");
      }
    });
  }

  function handleResetPassword(id: string) {
    if (isPending) return;

    startTransition(async () => {
      try {
        const result = await resetAdminUserPassword({ id, password: newPassword });
        if (result.ok) {
          notify.success(result.message ?? "Kata sandi diperbarui.");
          setResetId(null);
          setNewPassword("");
          refresh();
          return;
        }
        notify.error(result.message);
      } catch {
        notify.error("Kata sandi gagal diatur ulang.");
      }
    });
  }

  function handleDelete(user: AdminUserRow) {
    if (isPending) return;
    if (!window.confirm(`Hapus akun admin ${user.username}? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }

    startTransition(async () => {
      try {
        const result = await deleteAdminUser({ id: user.id });
        if (result.ok) {
          notify.success(result.message ?? "Akun admin dihapus.");
          refresh();
          return;
        }
        notify.error(result.message);
      } catch {
        notify.error("Akun admin gagal dihapus.");
      }
    });
  }

  return (
    <div className="space-y-5">
      <section className={`${adminCardClass} overflow-hidden`}>
        <div className="flex items-start gap-3 border-b border-neutral-200/80 px-4 py-4 sm:px-5">
          <span
            aria-hidden="true"
            className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
          >
            <IconUserCog size={20} stroke={1.9} />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900">
              Tambah Akun Admin
            </h2>
            <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-neutral-500 sm:text-sm">
              Buat akun baru dengan peran tertentu. Hanya Super Admin yang dapat
              mengelola akun.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreate} noValidate className="space-y-4 px-4 py-5 sm:px-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="new-username" className={adminLabelClass}>
                Username <span className="text-red-500">*</span>
              </label>
              <input
                id="new-username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                disabled={isPending}
                autoComplete="off"
                placeholder="mis. budi.s"
                className={adminInputClass}
                required
              />
              {createErrors.username ? (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {createErrors.username}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="new-name" className={adminLabelClass}>
                Nama Lengkap <span className="text-red-500">*</span>
              </label>
              <input
                id="new-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={isPending}
                maxLength={80}
                className={adminInputClass}
                required
              />
              {createErrors.name ? (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {createErrors.name}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="new-password" className={adminLabelClass}>
                Kata Sandi <span className="text-red-500">*</span>
              </label>
              <input
                id="new-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={isPending}
                autoComplete="new-password"
                placeholder="Minimal 8 karakter"
                className={adminInputClass}
                required
              />
              {createErrors.password ? (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {createErrors.password}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="new-role" className={adminLabelClass}>
                Peran
              </label>
              <select
                id="new-role"
                value={role}
                onChange={(event) => setRole(event.target.value as AdminRoleValue)}
                disabled={isPending}
                className={adminInputClass}
              >
                {ADMIN_ROLES.map((value) => (
                  <option key={value} value={value}>
                    {ADMIN_ROLE_LABEL[value]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-neutral-500">
              {ADMIN_ROLE_DESCRIPTION[role]}
            </p>
            <button type="submit" disabled={isPending} className={adminBtnPrimary}>
              <IconPlus size={17} stroke={2.2} aria-hidden="true" />
              {isPending ? "Menyimpan..." : "Buat Akun"}
            </button>
          </div>
        </form>
      </section>

      <section className={`${adminCardClass} overflow-hidden`}>
        <div className="border-b border-neutral-200/80 px-4 py-4 sm:px-5">
          <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900">
            Daftar Akun Admin
          </h2>
          <p className="mt-0.5 text-xs text-neutral-500">
            Total {users.length} akun terdaftar di database.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className={adminTableClass}>
            <caption className="sr-only">Daftar akun admin dan perannya</caption>
            <thead>
              <tr>
                <th scope="col" className={adminThClass}>Akun</th>
                <th scope="col" className={adminThClass}>Peran</th>
                <th scope="col" className={adminThClass}>Status</th>
                <th scope="col" className={adminThClass}>Login Terakhir</th>
                <th scope="col" className={adminThClass}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const isSelf = user.id === currentUserId;
                const isEditing = editingId === user.id;
                const isResetting = resetId === user.id;

                return (
                  <tr key={user.id} className="align-top">
                    <td className={adminTdClass}>
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            value={editName}
                            onChange={(event) => setEditName(event.target.value)}
                            disabled={isPending}
                            className={`${adminInputClass} h-9`}
                            aria-label={`Nama ${user.username}`}
                          />
                          <select
                            value={editRole}
                            onChange={(event) =>
                              setEditRole(event.target.value as AdminRoleValue)
                            }
                            disabled={isPending || isSelf}
                            className={`${adminInputClass} h-9`}
                            aria-label={`Peran ${user.username}`}
                          >
                            {ADMIN_ROLES.map((value) => (
                              <option key={value} value={value}>
                                {ADMIN_ROLE_LABEL[value]}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <>
                          <p className="text-sm font-semibold text-neutral-900">
                            {user.name}
                            {isSelf ? (
                              <span className="ml-1.5 rounded-full bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                                Anda
                              </span>
                            ) : null}
                          </p>
                          <p className="font-mono text-xs text-neutral-500">
                            {user.username}
                          </p>
                        </>
                      )}
                    </td>
                    <td className={adminTdClass}>
                      <span className="inline-flex rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-semibold text-neutral-700">
                        {ADMIN_ROLE_LABEL[user.role]}
                      </span>
                    </td>
                    <td className={adminTdClass}>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          user.active
                            ? "bg-green-50 text-green-700"
                            : "bg-neutral-100 text-neutral-500"
                        }`}
                      >
                        {user.active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className={`${adminTdClass} whitespace-nowrap text-xs text-neutral-600`}>
                      {user.lastLoginAt ? formatDateTimeId(user.lastLoginAt) : "-"}
                    </td>
                    <td className={adminTdClass}>
                      {isResetting ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            type="password"
                            value={newPassword}
                            onChange={(event) => setNewPassword(event.target.value)}
                            disabled={isPending}
                            placeholder="Sandi baru (min 8)"
                            className="h-8 w-40 rounded-lg border border-neutral-200 px-2.5 text-xs focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/15"
                            aria-label={`Kata sandi baru ${user.username}`}
                          />
                          <button
                            type="button"
                            onClick={() => handleResetPassword(user.id)}
                            disabled={isPending}
                            className={adminBtnSmall}
                          >
                            <IconCheck size={13} stroke={2.2} aria-hidden="true" />
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetId(null);
                              setNewPassword("");
                            }}
                            className={adminBtnSmall}
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleUpdate(user.id)}
                                disabled={isPending}
                                className={adminBtnSmall}
                              >
                                <IconCheck size={13} stroke={2.2} aria-hidden="true" />
                                Simpan
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className={adminBtnSmall}
                              >
                                Batal
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(user.id);
                                setEditName(user.name);
                                setEditRole(user.role);
                              }}
                              disabled={isPending}
                              className={adminBtnSmall}
                            >
                              Ubah
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setResetId(user.id);
                              setNewPassword("");
                            }}
                            disabled={isPending}
                            className={adminBtnSmall}
                          >
                            <IconKey size={13} stroke={2} aria-hidden="true" />
                            Reset Sandi
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(user)}
                            disabled={isPending || isSelf}
                            className={adminBtnSmall}
                          >
                            <IconPower size={13} stroke={2} aria-hidden="true" />
                            {user.active ? "Nonaktifkan" : "Aktifkan"}
                          </button>
                          {!isSelf ? (
                            <button
                              type="button"
                              onClick={() => handleDelete(user)}
                              disabled={isPending}
                              className={adminBtnDanger}
                              style={{ height: 32, paddingInline: 10, fontSize: 12 }}
                            >
                              <IconTrash size={13} stroke={2} aria-hidden="true" />
                              Hapus
                            </button>
                          ) : null}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="border-t border-neutral-200/80 bg-neutral-50/50 px-4 py-3 text-xs text-neutral-500 sm:px-5">
          Akun bawaan dari environment (<code>ADMIN_USERNAME</code>) tetap dapat
          digunakan sebagai Super Admin cadangan.
        </div>
      </section>
    </div>
  );
}
