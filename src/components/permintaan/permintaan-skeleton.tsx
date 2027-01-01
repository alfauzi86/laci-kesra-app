function SkeletonBlock({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse rounded-lg bg-background-tertiary ${className ?? ""}`}
    />
  );
}

export function PermintaanSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Memuat formulir permintaan…</span>

      <div
        aria-hidden="true"
        className="rounded-xl border border-stroke-primary bg-surface"
      >
        <div className="border-b border-stroke-primary px-4 py-5 sm:px-5 lg:px-6">
          <SkeletonBlock className="h-5 w-56" />
          <SkeletonBlock className="mt-2.5 h-3.5 w-80 max-w-full" />
        </div>

        <div className="px-4 py-5 sm:px-5 lg:px-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <SkeletonBlock className="mb-2 h-4 w-36" />
              <SkeletonBlock className="h-11 w-full rounded-lg" />
              <SkeletonBlock className="mt-2 h-3 w-56" />
            </div>
            <div>
              <SkeletonBlock className="mb-2 h-4 w-36" />
              <SkeletonBlock className="h-11 w-full rounded-lg" />
              <SkeletonBlock className="mt-2 h-3 w-48" />
            </div>
            <div>
              <SkeletonBlock className="mb-2 h-4 w-28" />
              <SkeletonBlock className="h-11 w-full rounded-lg" />
            </div>
          </div>

          <div className="mt-6 border-t border-stroke-primary pt-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <SkeletonBlock className="h-5 w-40" />
                <SkeletonBlock className="mt-2 h-3.5 w-72 max-w-full" />
              </div>
              <SkeletonBlock className="h-10 w-36 rounded-lg" />
            </div>
            <SkeletonBlock className="mt-4 h-36 w-full rounded-xl" />
          </div>
        </div>

        <div className="border-t border-stroke-primary px-4 py-4 sm:px-5 lg:px-6">
          <div className="flex items-center justify-between gap-3">
            <SkeletonBlock className="h-3.5 w-56 max-w-full" />
            <SkeletonBlock className="h-11 w-44 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
