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
        <span className="grid size-14 place-items-center rounded-2xl bg-neutral-100 text-neutral-500 ring-8 ring-neutral-50">
          <IconDatabaseOff size={26} stroke={1.7} aria-hidden="true" />
        </span>
        <h3 className="mt-4 text-base font-semibold text-neutral-900">
          Belum ada data persediaan
        </h3>
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-neutral-500">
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
      <span className="grid size-14 place-items-center rounded-2xl bg-blue-100 text-blue-600 ring-8 ring-blue-100/50">
        <IconSearchOff size={26} stroke={1.7} aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-base font-semibold text-neutral-900">
        Barang tidak ditemukan
      </h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-neutral-500">
        {description}
      </p>
      <button
        type="button"
        onClick={onReset}
        className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-blue-500 px-4 text-sm font-semibold text-white shadow-[0_2px_6px_rgba(9,104,246,0.24)] transition-colors hover:bg-blue-600 dark:hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20"
      >
        <IconRefresh size={16} stroke={2} aria-hidden="true" />
        Reset pencarian &amp; filter
      </button>
    </div>
  );
}
