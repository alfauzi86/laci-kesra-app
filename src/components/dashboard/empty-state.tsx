"use client";

import { Button } from "@idds/react";
import {
  IconDatabaseOff,
  IconRefresh,
  IconSearchOff,
} from "@tabler/icons-react";

type EmptyStateProps = {
  hasAnyItems: boolean;
  q: string;
  categoryName: string | null;
  onReset: () => void;
};

export function EmptyState({
  hasAnyItems,
  q,
  categoryName,
  onReset,
}: EmptyStateProps) {
  if (!hasAnyItems) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-12 text-center sm:px-6 sm:py-16">
        <span className="grid size-14 place-items-center rounded-xl bg-background-tertiary text-content-secondary">
          <IconDatabaseOff size={32} stroke={2} aria-hidden="true" />
        </span>
        <h3 className="mt-4 text-lg font-semibold text-content-primary">
          Belum ada data persediaan
        </h3>
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-content-secondary">
          Data barang persediaan belum tersedia. Silakan hubungi administrator
          untuk melengkapi data inventaris.
        </p>
      </div>
    );
  }

  const keyword = q.trim();
  let description: string;

  if (keyword && categoryName) {
    description = `Tidak ada barang di kategori ${categoryName} yang cocok dengan pencarian “${keyword}”. Coba kata kunci lain atau reset filter.`;
  } else if (keyword) {
    description = `Tidak ada barang yang cocok dengan pencarian “${keyword}”. Coba kata kunci lain atau periksa kembali ejaannya.`;
  } else if (categoryName) {
    description = `Belum ada barang yang tercatat dalam kategori ${categoryName}. Pilih kategori lain atau reset filter.`;
  } else {
    description =
      "Tidak ada barang yang dapat ditampilkan. Coba ubah pencarian atau filter yang digunakan.";
  }

  return (
    <div className="flex flex-col items-center justify-center px-4 py-12 text-center sm:px-6 sm:py-16">
      <span className="grid size-14 place-items-center rounded-xl bg-blue-100 text-blue-600">
        <IconSearchOff size={32} stroke={2} aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-lg font-semibold text-content-primary">
        Barang tidak ditemukan
      </h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-content-secondary">
        {description}
      </p>
      <Button type="button" hierarchy="secondary" onClick={onReset} className="mt-5" prefixIcon={<IconRefresh size={16} stroke={1.25} aria-hidden="true" />}>
        Reset pencarian dan filter
      </Button>
    </div>
  );
}
