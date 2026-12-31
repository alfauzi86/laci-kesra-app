"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { TextField } from "@idds/react";
import {
  IconFolder,
  IconRefresh,
  IconSearch,
} from "@tabler/icons-react";
import { cn } from "@/lib/cn";
import { buildInventoryHref } from "@/lib/inventory/params";
import { getStockStatus } from "@/lib/inventory/status";
import type {
  InventoryCategory,
  InventoryPage,
  InventoryQuery,
  InventorySummary,
  PageSize,
  StockStatus,
} from "@/lib/inventory/types";
import { CategorySelect } from "./category-select";
import { EmptyState } from "./empty-state";
import { Pagination } from "./pagination";
import { StockStatusBadge } from "./stock-status-badge";
import { SummaryCards } from "./summary-cards";

type InventoryWorkspaceProps = {
  categories: InventoryCategory[];
  summary: InventorySummary;
  query: InventoryQuery;
  data: InventoryPage;
};

type CommitOptions = {
  scrollToList?: boolean;
};

const SEARCH_DEBOUNCE_MS = 400;

const LEGEND_ITEMS: Array<{ label: string; dotClassName: string }> = [
  { label: "Tersedia", dotClassName: "bg-green-500" },
  { label: "Menipis", dotClassName: "bg-yellow-400" },
  { label: "Habis", dotClassName: "bg-red-500" },
];

function stockTextClassName(status: StockStatus): string {
  if (status === "habis") {
    return "text-red-700";
  }

  if (status === "menipis") {
    return "text-yellow-700";
  }

  return "text-neutral-900";
}

export function InventoryWorkspace({
  categories,
  summary,
  query,
  data,
}: InventoryWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  // Target query terakhir yang dikirim ke URL. Dipakai agar beberapa aksi
  // beruntun (mis. ketik pencarian lalu ganti kategori) tidak saling menimpa.
  const latestQueryRef = useRef<InventoryQuery>(query);
  const lastCommittedQRef = useRef(query.q);
  const debounceRef = useRef<number | null>(null);
  const listSectionRef = useRef<HTMLElement>(null);

  const [searchText, setSearchText] = useState(query.q);

  // Sinkronkan target dengan data yang benar-benar dikirim server.
  useEffect(() => {
    latestQueryRef.current = query;
  }, [query]);

  // Ikuti perubahan URL dari luar (tombol kembali/maju peramban).
  useEffect(() => {
    if (query.q === lastCommittedQRef.current) {
      return;
    }

    lastCommittedQRef.current = query.q;
    setSearchText(query.q);
  }, [query.q]);

  const cancelPendingSearch = useCallback(() => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
  }, []);

  const commitQuery = useCallback(
    (patch: Partial<InventoryQuery>, options: CommitOptions = {}) => {
      cancelPendingSearch();

      const current = latestQueryRef.current;
      const next: InventoryQuery = {
        q: (patch.q ?? current.q).trim(),
        category:
          patch.category !== undefined ? patch.category : current.category,
        page: Math.max(1, patch.page ?? current.page),
        perPage: patch.perPage ?? current.perPage,
      };

      lastCommittedQRef.current = next.q;

      const unchanged =
        next.q === current.q &&
        next.category === current.category &&
        next.page === current.page &&
        next.perPage === current.perPage;

      if (unchanged) {
        return;
      }

      latestQueryRef.current = next;

      startTransition(() => {
        router.replace(buildInventoryHref(pathname, next), { scroll: false });
      });

      if (options.scrollToList) {
        window.requestAnimationFrame(() => {
          const reduceMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches;

          listSectionRef.current?.scrollIntoView({
            behavior: reduceMotion ? "auto" : "smooth",
            block: "start",
          });
        });
      }
    },
    [cancelPendingSearch, pathname, router, startTransition],
  );

  // Pencarian otomatis setelah pengguna berhenti mengetik.
  useEffect(() => {
    const trimmed = searchText.trim();

    if (trimmed === lastCommittedQRef.current) {
      return;
    }

    const timer = window.setTimeout(() => {
      debounceRef.current = null;
      commitQuery({ q: trimmed, page: 1 });
    }, SEARCH_DEBOUNCE_MS);

    debounceRef.current = timer;

    return () => {
      window.clearTimeout(timer);

      if (debounceRef.current === timer) {
        debounceRef.current = null;
      }
    };
  }, [searchText, commitQuery]);

  useEffect(
    () => () => {
      cancelPendingSearch();
    },
    [cancelPendingSearch],
  );

  const hasActiveFilters = query.q.length > 0 || query.category !== null;
  const activeCategoryName =
    categories.find((category) => category.slug === query.category)?.name ??
    null;

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    commitQuery({ q: searchText, page: 1 });
  }

  function handleSearchClear() {
    setSearchText("");
    commitQuery({ q: "", page: 1 });
  }

  function handleCategoryChange(slug: string | null) {
    commitQuery({ q: searchText, category: slug, page: 1 });
  }

  function handlePageChange(nextPage: number) {
    if (nextPage === data.page || nextPage < 1 || nextPage > data.totalPages) {
      return;
    }

    commitQuery({ q: searchText, page: nextPage }, { scrollToList: true });
  }

  function handlePageSizeChange(nextPerPage: PageSize) {
    if (nextPerPage === data.perPage) {
      return;
    }

    commitQuery(
      { q: searchText, perPage: nextPerPage, page: 1 },
      { scrollToList: true },
    );
  }

  function handleReset() {
    setSearchText("");
    commitQuery({ q: "", category: null, page: 1 });
    listSectionRef.current?.focus({ preventScroll: true });
  }

  return (
    <div>
      <SummaryCards summary={summary} categoryCount={categories.length} />

      <section
        ref={listSectionRef}
        id="daftar-persediaan"
        aria-labelledby="daftar-persediaan-title"
        tabIndex={-1}
        className="mt-5 scroll-mt-24 outline-none sm:mt-6"
      >
        <div className="relative rounded-2xl border border-neutral-200/80 bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {isPending ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden rounded-t-2xl bg-blue-100"
            >
              <div className="inventory-progress-bar h-full rounded-full bg-blue-500" />
            </div>
          ) : null}

          <div className="px-4 pt-5 sm:px-5 lg:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2
                  id="daftar-persediaan-title"
                  className="text-base font-bold tracking-[-0.01em] text-neutral-900 sm:text-lg"
                >
                  Daftar Persediaan
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-neutral-500 sm:text-sm">
                  Cari barang berdasarkan nama atau kode, lalu saring sesuai
                  kategori.
                </p>
              </div>

              <div
                role="group"
                aria-label="Keterangan warna status stok"
                className="hidden shrink-0 items-center gap-4 pt-1.5 lg:flex"
              >
                {LEGEND_ITEMS.map((item) => (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-2 text-xs font-medium text-neutral-500"
                  >
                    <span
                      aria-hidden="true"
                      className={cn("size-2 rounded-full", item.dotClassName)}
                    />
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="sticky top-16 z-30 mt-4 border-b border-neutral-200/80 bg-surface px-4 py-3.5 sm:mt-5 sm:px-5 lg:top-[72px] lg:px-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-end">
              <form
                role="search"
                aria-label="Cari barang persediaan"
                onSubmit={handleSearchSubmit}
                className="min-w-0 flex-1"
              >
                <TextField
                  id="inventory-search"
                  label="Cari barang"
                  value={searchText}
                  onChange={(value) => setSearchText(value)}
                  onClear={handleSearchClear}
                  placeholder="Nama barang atau kode, mis. ATK-001"
                  prefixIcon={
                    <IconSearch
                      size={18}
                      stroke={1.9}
                      aria-hidden="true"
                      className="text-neutral-500"
                    />
                  }
                  showClearButton
                  maxLength={80}
                  autoComplete="off"
                  spellCheck={false}
                  className="inventory-search"
                />
              </form>

              <div className="flex items-end gap-2.5">
                <CategorySelect
                  categories={categories}
                  totalItems={summary.total}
                  value={query.category}
                  onChange={handleCategoryChange}
                />

                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Reset pencarian dan filter"
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-[10px] border border-neutral-200 bg-surface px-3.5 text-sm font-medium text-neutral-700 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-colors hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900 focus-visible:border-blue-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15"
                  >
                    <IconRefresh size={16} stroke={2} aria-hidden="true" />
                    Reset
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <span className="sr-only" role="status" aria-live="polite">
            {isPending ? "Memuat data persediaan terbaru…" : ""}
          </span>

          <div
            aria-busy={isPending}
            className={cn(
              "border-t border-neutral-200/80 transition-opacity duration-200",
              isPending && "opacity-60",
            )}
          >
            {data.total === 0 ? (
              <EmptyState
                hasAnyItems={summary.total > 0}
                q={query.q}
                categoryName={activeCategoryName}
                onReset={handleReset}
              />
            ) : (
              <>
                {/* Tabel untuk tablet dan desktop */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[680px] border-collapse text-left">
                    <caption className="sr-only">
                      Daftar barang persediaan beserta jumlah stok dan
                      statusnya
                    </caption>
                    <thead>
                      <tr className="border-b border-neutral-200/80 bg-neutral-50/80 text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-500">
                        <th
                          scope="col"
                          className="w-[120px] py-3 pl-5 pr-3 font-semibold lg:w-[136px] lg:pl-6"
                        >
                          Kode
                        </th>
                        <th
                          scope="col"
                          className="px-3 py-3 font-semibold"
                        >
                          Nama Barang
                        </th>
                        <th
                          scope="col"
                          className="w-[136px] px-3 py-3 font-semibold lg:w-[156px]"
                        >
                          Persediaan
                        </th>
                        <th
                          scope="col"
                          className="w-[132px] py-3 pl-3 pr-5 font-semibold lg:w-[148px] lg:pr-6"
                        >
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.items.map((item) => {
                        const status = getStockStatus(
                          item.stock,
                          item.minimumStock,
                        );

                        return (
                          <tr
                            key={item.id}
                            className="border-b border-neutral-100 transition-colors duration-150 last:border-b-0 hover:bg-blue-50/30"
                          >
                            <td className="whitespace-nowrap py-4 pl-5 pr-3 align-middle lg:pl-6">
                              <span className="inline-flex items-center rounded-md border border-neutral-200/70 bg-neutral-50 px-2 py-1 font-mono text-xs font-medium tracking-tight text-neutral-700">
                                {item.code}
                              </span>
                            </td>
                            <td className="px-3 py-4 align-middle">
                              <p className="text-sm font-semibold leading-snug text-neutral-900">
                                {item.name}
                              </p>
                              <p className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500">
                                <IconFolder
                                  size={13}
                                  stroke={1.8}
                                  aria-hidden="true"
                                  className="shrink-0 text-neutral-400"
                                />
                                {item.category.name}
                              </p>
                            </td>
                            <td className="px-3 py-4 align-middle">
                              <span className="inline-flex items-baseline gap-1.5">
                                <span
                                  className={cn(
                                    "text-[15px] font-semibold tabular-nums",
                                    stockTextClassName(status),
                                  )}
                                >
                                  {item.stock}
                                </span>
                                <span className="text-sm text-neutral-500">
                                  {item.unit}
                                </span>
                              </span>
                            </td>
                            <td className="py-4 pl-3 pr-5 align-middle lg:pr-6">
                              <StockStatusBadge status={status} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Kartu ringkas untuk ponsel */}
                <ul className="md:hidden">
                  {data.items.map((item) => {
                    const status = getStockStatus(
                      item.stock,
                      item.minimumStock,
                    );

                    return (
                      <li
                        key={item.id}
                        className="border-b border-neutral-100 last:border-b-0"
                      >
                        <article className="px-4 py-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <span className="inline-flex items-center rounded-md border border-neutral-200/70 bg-neutral-50 px-2 py-1 font-mono text-[11px] font-medium tracking-tight text-neutral-700">
                                {item.code}
                              </span>
                              <h3 className="mt-2 text-[15px] font-semibold leading-snug text-neutral-900">
                                {item.name}
                              </h3>
                              <p className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500">
                                <IconFolder
                                  size={13}
                                  stroke={1.8}
                                  aria-hidden="true"
                                  className="shrink-0 text-neutral-400"
                                />
                                {item.category.name}
                              </p>
                            </div>
                            <StockStatusBadge
                              status={status}
                              className="mt-0.5 shrink-0"
                            />
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-neutral-50 px-3.5 py-2.5">
                            <span className="text-xs font-medium text-neutral-500">
                              Persediaan
                            </span>
                            <span className="inline-flex items-baseline gap-1.5">
                              <span
                                className={cn(
                                  "text-base font-bold tabular-nums",
                                  stockTextClassName(status),
                                )}
                              >
                                {item.stock}
                              </span>
                              <span className="text-sm text-neutral-600">
                                {item.unit}
                              </span>
                            </span>
                          </div>
                        </article>
                      </li>
                    );
                  })}
                </ul>

                <Pagination
                  page={data.page}
                  totalPages={data.totalPages}
                  perPage={data.perPage}
                  total={data.total}
                  onPageChange={handlePageChange}
                  onPageSizeChange={handlePageSizeChange}
                  disabled={isPending}
                />
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
