export function DashboardHero() {
  return (
    <div className="mb-5 sm:mb-6 lg:mb-7">
      <p className="inline-flex items-center gap-2 rounded-full border border-blue-200/70 bg-surface/80 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-blue-700 shadow-[0_1px_2px_rgba(16,24,40,0.04)] backdrop-blur sm:text-[11px]">
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full bg-blue-500"
        />
        Bagian Kesejahteraan Rakyat
      </p>
      <h1 className="mt-3.5 text-[26px] font-bold leading-tight tracking-[-0.03em] text-neutral-900 sm:text-[32px] lg:text-[34px]">
        Dashboard Inventaris
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600 sm:text-[15px]">
        Pantau ketersediaan barang persediaan Kesra dalam satu tampilan, mulai
        dari total jenis barang hingga stok yang perlu segera ditindaklanjuti.
      </p>
    </div>
  );
}
