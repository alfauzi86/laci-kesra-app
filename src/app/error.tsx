"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@idds/react";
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
    <div className="mx-auto flex w-full max-w-[1200px] items-center justify-center px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:px-8 lg:pb-24 lg:pt-16">
      <div
        role="alert"
        className="w-full max-w-lg rounded-xl border border-stroke-primary bg-surface px-6 py-10 text-center sm:px-10 sm:py-12"
      >
        <span className="mx-auto grid size-14 place-items-center rounded-xl bg-red-100 text-red-700">
          <IconAlertTriangle size={32} stroke={2} aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-content-primary">
          Data persediaan gagal dimuat
        </h1>
        <p className="mx-auto mt-2.5 max-w-sm text-sm leading-relaxed text-content-secondary">
          Terjadi kendala saat menghubungkan aplikasi dengan basis data.
          Silakan coba muat ulang. Jika kendala berlanjut, hubungi
          administrator sistem.
        </p>

        <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Button
            type="button"
            hierarchy="primary"
            onClick={() => reset()}
            prefixIcon={<IconRefresh size={16} stroke={1.25} aria-hidden="true" />}
          >
            Coba lagi
          </Button>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-stroke-primary bg-surface px-4 text-sm font-medium text-content-primary transition-colors hover:bg-background-tertiary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15"
          >
            <IconArrowLeft size={16} stroke={1.25} aria-hidden="true" />
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
