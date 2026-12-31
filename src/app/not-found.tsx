import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowLeft, IconSearchOff } from "@tabler/icons-react";

export const metadata: Metadata = {
  title: "Halaman Tidak Ditemukan",
};

export default function NotFound() {
  return (
    <div className="page-backdrop">
      <div className="mx-auto flex w-full max-w-[1200px] items-center justify-center px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:px-8 lg:pb-24 lg:pt-16">
        <div className="w-full max-w-lg rounded-2xl border border-neutral-200/80 bg-surface px-6 py-10 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:px-10 sm:py-12">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-100 text-blue-600 ring-8 ring-blue-100/50">
            <IconSearchOff size={26} stroke={1.7} aria-hidden="true" />
          </span>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-blue-600">
            Galat 404
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-[-0.02em] text-neutral-900">
            Halaman tidak ditemukan
          </h1>
          <p className="mx-auto mt-2.5 max-w-sm text-sm leading-relaxed text-neutral-600">
            Halaman yang Anda cari mungkin telah dipindahkan, atau tautan yang
            Anda buka sudah tidak tersedia.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-blue-500 px-5 text-sm font-semibold text-white shadow-[0_2px_8px_rgba(9,104,246,0.28)] transition-colors hover:bg-blue-600 dark:hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20"
          >
            <IconArrowLeft size={17} stroke={2} aria-hidden="true" />
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
