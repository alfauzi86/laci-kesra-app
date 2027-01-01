export function SiteFooter() {
  return (
    <footer className="no-print mt-auto border-t border-neutral-200/70 bg-surface/50">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-1.5 px-4 pb-24 pt-6 text-center text-xs leading-relaxed text-neutral-500 sm:px-6 md:flex-row md:pb-6 md:text-left lg:px-8">
        <p>
          &copy; <span className="font-medium text-neutral-700">LACI KESRA</span>{" "}
          &middot; Bagian Kesejahteraan Rakyat
        </p>
        <p>Sekretariat Daerah Kabupaten Kediri</p>
      </div>
    </footer>
  );
}
