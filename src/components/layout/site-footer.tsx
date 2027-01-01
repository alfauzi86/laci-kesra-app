export function SiteFooter() {
  return (
    <footer className="no-print mt-auto border-t border-stroke-primary bg-surface/50">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-1.5 px-4 pb-24 pt-6 text-center text-xs leading-relaxed text-content-secondary sm:px-6 md:flex-row md:pb-6 md:text-left lg:px-8">
        <p>
          &copy; <span className="font-medium text-content-secondary">LACI KESRA</span>{" "}
          &middot; Bagian Kesejahteraan Rakyat
        </p>
        <p>Sekretariat Daerah Kabupaten Kediri</p>
      </div>
    </footer>
  );
}
