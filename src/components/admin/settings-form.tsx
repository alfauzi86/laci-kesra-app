"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { IconCheck, IconDeviceFloppy } from "@tabler/icons-react";
import type { AppSettingData } from "@/lib/admin/queries/settings";
import { updateAppSetting } from "@/lib/admin/settings-actions";
import { useActionToast } from "@/components/providers/use-action-toast";
import { adminBtnPrimary, adminInputClass, adminLabelClass } from "./styles";

export function SettingsForm({ initial }: { initial: AppSettingData }) {
  const router = useRouter();
  const notify = useActionToast();
  const [instansi, setInstansi] = useState(initial.instansi);
  const [alamat, setAlamat] = useState(initial.alamat ?? "");
  const [telepon, setTelepon] = useState(initial.telepon ?? "");
  const [email, setEmail] = useState(initial.email ?? "");
  const [penandatangan, setPenandatangan] = useState(initial.penandatangan ?? "");
  const [jabatan, setJabatan] = useState(initial.jabatan ?? "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    startTransition(async () => {
      try {
        const result = await updateAppSetting({
          instansi,
          alamat,
          telepon,
          email,
          penandatangan,
          jabatan,
        });

        if (result.ok) {
          setFieldErrors({});
          notify.success(result.message ?? "Pengaturan disimpan.");
          router.refresh();
          return;
        }

        setFieldErrors(result.fieldErrors ?? {});
        notify.error(result.message);
      } catch {
        notify.error("Pengaturan gagal disimpan. Periksa koneksi lalu coba lagi.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <label htmlFor="setting-instansi" className={adminLabelClass}>
          Nama Instansi / Bagian <span className="text-red-500">*</span>
        </label>
        <input
          id="setting-instansi"
          value={instansi}
          onChange={(event) => setInstansi(event.target.value)}
          disabled={isPending}
          maxLength={120}
          className={adminInputClass}
          required
        />
        <p className="mt-1 text-xs text-neutral-500">
          Ditampilkan sebagai kop pada laporan dan berkas Excel.
        </p>
        {fieldErrors.instansi ? (
          <p role="alert" className="mt-1 text-xs font-medium text-red-600">
            {fieldErrors.instansi}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="setting-alamat" className={adminLabelClass}>
          Alamat
        </label>
        <textarea
          id="setting-alamat"
          value={alamat}
          onChange={(event) => setAlamat(event.target.value)}
          disabled={isPending}
          rows={2}
          maxLength={300}
          className={`${adminInputClass} h-auto min-h-[72px] py-2.5`}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="setting-telepon" className={adminLabelClass}>
            Telepon
          </label>
          <input
            id="setting-telepon"
            value={telepon}
            onChange={(event) => setTelepon(event.target.value)}
            disabled={isPending}
            maxLength={120}
            className={adminInputClass}
          />
        </div>
        <div>
          <label htmlFor="setting-email" className={adminLabelClass}>
            Email
          </label>
          <input
            id="setting-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isPending}
            maxLength={120}
            className={adminInputClass}
            aria-invalid={fieldErrors.email ? true : undefined}
          />
          {fieldErrors.email ? (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="setting-penandatangan" className={adminLabelClass}>
            Nama Penandatangan Laporan
          </label>
          <input
            id="setting-penandatangan"
            value={penandatangan}
            onChange={(event) => setPenandatangan(event.target.value)}
            disabled={isPending}
            maxLength={120}
            placeholder="Mis. Kepala Bagian Kesra"
            className={adminInputClass}
          />
        </div>
        <div>
          <label htmlFor="setting-jabatan" className={adminLabelClass}>
            Jabatan Penandatangan
          </label>
          <input
            id="setting-jabatan"
            value={jabatan}
            onChange={(event) => setJabatan(event.target.value)}
            disabled={isPending}
            maxLength={120}
            placeholder="Mis. Kepala Bagian"
            className={adminInputClass}
          />
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-neutral-200/80 pt-4">
        <button type="submit" disabled={isPending} className={adminBtnPrimary}>
          {isPending ? (
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
            />
          ) : (
            <IconDeviceFloppy size={17} stroke={2} aria-hidden="true" />
          )}
          {isPending ? "Menyimpan..." : "Simpan Pengaturan"}
        </button>
        <p className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
          <IconCheck size={14} stroke={2} aria-hidden="true" className="text-green-600" />
          Perubahan langsung berlaku pada laporan berikutnya.
        </p>
      </div>
    </form>
  );
}
