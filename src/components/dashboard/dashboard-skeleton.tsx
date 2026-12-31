import { cn } from "@/lib/cn";

type DashboardSkeletonProps = {
  showHero?: boolean;
};

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block animate-pulse rounded-lg bg-neutral-200/70",
        className,
      )}
    />
  );
}

export function DashboardSkeleton({ showHero = false }: DashboardSkeletonProps) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Memuat data persediaan…</span>

      <div aria-hidden="true">
        {showHero ? (
          <div className="mb-5 sm:mb-6 lg:mb-7">
            <SkeletonBlock className="h-7 w-56 rounded-full" />
            <SkeletonBlock className="mt-4 h-9 w-72 max-w-full rounded-xl sm:h-10 sm:w-96" />
            <SkeletonBlock className="mt-3 h-4 w-full max-w-2xl" />
            <SkeletonBlock className="mt-2 h-4 w-4/5 max-w-xl" />
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="rounded-2xl border border-neutral-200/80 bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <SkeletonBlock className="mt-1 h-4 w-20" />
                <SkeletonBlock className="size-8 rounded-lg sm:size-10 sm:rounded-xl" />
              </div>
              <SkeletonBlock className="mt-3 h-8 w-14 rounded-lg sm:h-9 sm:w-16" />
              <SkeletonBlock className="mt-4 h-1.5 w-full rounded-full" />
              <SkeletonBlock className="mt-3 h-3 w-24" />
            </div>
          ))}
        </div>

        <div className="mt-5 rounded-2xl border border-neutral-200/80 bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:mt-6">
          <div className="flex flex-col gap-4 px-4 pb-4 pt-5 sm:flex-row sm:items-center sm:justify-between sm:px-5 lg:px-6">
            <div>
              <SkeletonBlock className="h-5 w-44" />
              <SkeletonBlock className="mt-2 h-3.5 w-64 max-w-full" />
            </div>
            <SkeletonBlock className="hidden h-4 w-52 lg:block" />
          </div>

          <div className="flex flex-col gap-3 px-4 pb-5 sm:px-5 md:flex-row md:items-end lg:px-6">
            <div className="flex-1">
              <SkeletonBlock className="mb-2 h-4 w-24" />
              <SkeletonBlock className="h-11 w-full rounded-[10px]" />
            </div>
            <div className="flex items-end gap-2.5">
              <div className="min-w-0 flex-1 md:w-60 md:flex-none xl:w-64">
                <SkeletonBlock className="mb-2 h-4 w-16" />
                <SkeletonBlock className="h-11 w-full rounded-[10px]" />
              </div>
            </div>
          </div>

          <div className="border-t border-neutral-200/80">
            <div className="hidden h-11 items-center gap-4 border-b border-neutral-200/80 bg-neutral-50/80 px-5 md:flex lg:px-6">
              <SkeletonBlock className="h-3 w-14" />
              <SkeletonBlock className="h-3 w-28" />
              <SkeletonBlock className="ml-auto h-3 w-20" />
              <SkeletonBlock className="h-3 w-16" />
            </div>

            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center gap-4 border-b border-neutral-100 px-4 py-4 last:border-b-0 sm:px-5 lg:px-6"
              >
                <SkeletonBlock className="hidden h-7 w-16 rounded-md md:block" />
                <div className="min-w-0 flex-1">
                  <SkeletonBlock className="h-4 w-2/3 max-w-xs" />
                  <SkeletonBlock className="mt-2 h-3 w-28" />
                </div>
                <SkeletonBlock className="hidden h-5 w-16 md:block" />
                <SkeletonBlock className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
