import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowLeft, IconSearchOff } from "@tabler/icons-react";

export const metadata: Metadata = {
  title: "Halaman Tidak Ditemukan",
};

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] items-center justify-center px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:px-8 lg:pb-24 lg:pt-16">
      <div className="w-full max-w-lg rounded-xl border border-stroke-primary bg-surface px-6 py-10 text-center sm:px-10 sm:py-12">
        <span className="mx-auto grid size-14 place-items-center rounded-xl bg-blue-100 text-blue-600">
          <IconSearchOff size={32} stroke={2} aria-hidden="true" />
        </span>
        <p className="mt-5 text-xs font-semibold text-content-guide">
          Galat 404
        </p>
        <h1 className="mt-2 text-2xl font-bold text-content-primary">
          Halaman tidak ditemukan
        </h1>
        <p className="mx-auto mt-2.5 max-w-sm text-sm leading-relaxed text-content-secondary">
          Halaman yang Anda cari mungkin telah dipindahkan, atau tautan yang
          Anda buka sudah tidak tersedia.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-500 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 dark:hover:bg-blue-400"
        >
          <IconArrowLeft size={16} stroke={1.25} aria-hidden="true" />
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
}
