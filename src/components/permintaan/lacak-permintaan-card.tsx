"use client";

import { useState, useTransition, type FormEvent } from "react";
import { TextField } from "@idds/react";
import {
  IconAlertCircle,
  IconClockHour4,
  IconFileSearch,
  IconSearch,
  IconUser,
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
import { lacakPermintaan } from "@/lib/permintaan/actions";
import type { LacakPermintaanData } from "@/lib/permintaan/types";

export function LacakPermintaanCard() {
  const [nomor, setNomor] = useState("");
  const [data, setData] = useState<LacakPermintaanData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const cleanNomor = nomor.trim().toUpperCase();

    if (!cleanNomor) {
      setErrorMessage("Nomor permintaan wajib diisi.");
      setData(null);
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      try {
        const result = await lacakPermintaan({ nomor: cleanNomor });

        if (result.ok) {
          setData(result.data);
          setErrorMessage(null);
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

  return (
    <section className="rounded-2xl border border-neutral-200/80 bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="border-b border-neutral-200/80 px-4 py-5 sm:px-5 lg:px-6">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
          >
            <IconFileSearch size={20} stroke={1.9} />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900 sm:text-lg">
              Lacak Permintaan
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-neutral-500 sm:text-sm">
              Masukkan nomor permintaan untuk melihat status keputusan dan
              rincian barang yang disetujui.
            </p>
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
              label="Nomor Permintaan"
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
                  className="text-neutral-500"
                />
              }
            />
          </div>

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
              <IconSearch size={17} stroke={2} aria-hidden="true" />
            )}
            {isPending ? "Mencari..." : "Lacak"}
          </button>
        </form>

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

        {data ? (
          <div className="mt-5 overflow-hidden rounded-xl border border-neutral-200/80">
            <div className="border-b border-neutral-200/80 bg-neutral-50/70 px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-sm font-bold text-neutral-900">
                  {data.nomor}
                </p>
                <PermintaanStatusBadge status={data.status} />
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-neutral-500 sm:text-sm">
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
                <p className="mt-2 text-xs text-neutral-500">
                  Diputuskan {formatDateTimeId(data.diputuskanAt)} WIB
                </p>
              ) : (
                <p className="mt-2 text-xs text-neutral-500">
                  Belum seluruh barang diputuskan
                </p>
              )}
              {data.catatan ? (
                <div className="mt-3 rounded-lg border border-neutral-200/80 bg-surface px-3 py-2.5 text-xs leading-relaxed text-neutral-700">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-500">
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
                      <span className="inline-flex items-center rounded-md border border-neutral-200/70 bg-neutral-50 px-2 py-0.5 font-mono text-[11px] font-medium text-neutral-700">
                        {item.code}
                      </span>
                      <p className="text-sm font-semibold text-neutral-900">
                        {item.name}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-neutral-500">
                      Diminta {formatNumber(item.jumlah)} {item.unit}
                      {item.status === "APPROVED"
                        ? ` · Disetujui ${formatNumber(item.jumlahDisetujui)} ${item.unit}`
                        : ""}
                    </p>
                    {item.catatan ? (
                      <p className="mt-1 max-w-xl text-xs italic leading-relaxed text-neutral-500">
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
    </section>
  );
}
