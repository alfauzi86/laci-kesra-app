"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconRefresh,
} from "@tabler/icons-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="page-backdrop">
      <div className="mx-auto flex w-full max-w-[1200px] items-center justify-center px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:px-8 lg:pb-24 lg:pt-16">
        <div
          role="alert"
          className="w-full max-w-lg rounded-2xl border border-neutral-200/80 bg-surface px-6 py-10 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:px-10 sm:py-12"
        >
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-red-100 text-red-700 ring-8 ring-red-100/50">
            <IconAlertTriangle size={26} stroke={1.8} aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-bold tracking-[-0.02em] text-neutral-900">
            Data persediaan gagal dimuat
          </h1>
          <p className="mx-auto mt-2.5 max-w-sm text-sm leading-relaxed text-neutral-600">
            Terjadi kendala saat menghubungkan aplikasi dengan basis data.
            Silakan coba muat ulang. Jika kendala berlanjut, hubungi
            administrator sistem.
          </p>

          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-blue-500 px-5 text-sm font-semibold text-white shadow-[0_2px_8px_rgba(9,104,246,0.28)] transition-colors hover:bg-blue-600 dark:hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20"
            >
              <IconRefresh size={17} stroke={2} aria-hidden="true" />
              Coba Lagi
            </button>
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] border border-neutral-200 bg-surface px-5 text-sm font-semibold text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15"
            >
              <IconArrowLeft size={17} stroke={2} aria-hidden="true" />
              Kembali ke Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
