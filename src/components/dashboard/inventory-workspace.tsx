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
import { Button, TextField } from "@idds/react";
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

  return "text-content-primary";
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
        <div className="relative rounded-xl border border-stroke-primary bg-surface">
          {isPending ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 animate-pulse rounded-t-xl bg-blue-500"
            />
          ) : null}

          <div className="px-4 pt-5 sm:px-5 lg:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2
                  id="daftar-persediaan-title"
                  className="text-lg font-semibold text-content-primary"
                >
                  Daftar Persediaan
                </h2>
              </div>

              <div
                role="group"
                aria-label="Keterangan warna status stok"
                className="hidden shrink-0 items-center gap-4 pt-1.5 lg:flex"
              >
                {LEGEND_ITEMS.map((item) => (
                  <span
                    key={item.label}
                    className="inline-flex w-20 items-center gap-2 text-xs font-medium text-content-secondary"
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

          <div className="sticky top-16 z-30 mt-1 border-b border-stroke-primary bg-surface px-4 py-4 sm:mt-2 sm:px-5 lg:top-16 lg:px-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-end">
              <form
                role="search"
                aria-label="Cari barang persediaan"
                onSubmit={handleSearchSubmit}
                className="min-w-0 flex-1"
              >
                <TextField
                  id="inventory-search"
                  aria-label="Cari barang"
                  value={searchText}
                  onChange={(value) => setSearchText(value)}
                  onClear={handleSearchClear}
                  placeholder="Nama barang atau kode, mis. ATK-001"
                  prefixIcon={
                    <IconSearch
                      size={20}
                      stroke={1.5}
                      aria-hidden="true"
                      className="text-content-secondary"
                    />
                  }
                  showClearButton
                  maxLength={80}
                  autoComplete="off"
                  spellCheck={false}
                  size="lg"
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
                  <Button
                    type="button"
                    hierarchy="secondary"
                    size="lg"
                    onClick={handleReset}
                    aria-label="Reset pencarian dan filter"
                    prefixIcon={<IconRefresh size={16} stroke={1.25} aria-hidden="true" />}
                  >
                    Reset
                  </Button>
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
              "border-t border-stroke-primary transition-opacity duration-200",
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
                      <tr className="border-b border-stroke-primary bg-background-secondary text-xs font-medium text-content-secondary">
                        <th
                          scope="col"
                          className="w-[120px] py-3 pl-5 pr-3 font-medium lg:w-[136px] lg:pl-6"
                        >
                          Kode
                        </th>
                        <th
                          scope="col"
                          className="px-3 py-3 font-medium"
                        >
                          Nama barang
                        </th>
                        <th
                          scope="col"
                          className="w-[136px] px-3 py-3 text-right font-medium lg:w-[156px]"
                        >
                          Persediaan
                        </th>
                        <th
                          scope="col"
                          className="w-[132px] py-3 pl-3 pr-5 font-medium lg:w-[148px] lg:pr-6"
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
                            className="border-b border-stroke-primary transition-colors duration-150 last:border-b-0 hover:bg-background-secondary"
                          >
                            <td className="whitespace-nowrap py-4 pl-5 pr-3 align-middle lg:pl-6">
                              <span className="inline-flex items-center rounded-md border border-stroke-primary bg-background-secondary px-2 py-1 text-xs font-medium tabular-nums text-content-secondary">
                                {item.code}
                              </span>
                            </td>
                            <td className="px-3 py-4 align-middle">
                              <p className="text-base font-medium leading-snug text-content-primary">
                                {item.name}
                              </p>
                              <p className="mt-1 flex items-center gap-1.5 text-xs text-content-secondary">
                                <IconFolder
                                  size={14}
                                  stroke={1.25}
                                  aria-hidden="true"
                                  className="shrink-0 text-content-tertiary"
                                />
                                {item.category.name}
                              </p>
                            </td>
                            <td className="px-3 py-4 text-right align-middle">
                              <span className="inline-flex items-baseline justify-end gap-1.5">
                                <span
                                  className={cn(
                                    "text-base font-semibold tabular-nums",
                                    stockTextClassName(status),
                                  )}
                                >
                                  {item.stock}
                                </span>
                                <span className="text-sm text-content-secondary">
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
                        className="border-b border-stroke-primary last:border-b-0"
                      >
                        <article className="px-4 py-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <span className="inline-flex items-center rounded-md border border-stroke-primary bg-background-secondary px-2 py-1 text-xs font-medium tabular-nums text-content-secondary">
                                {item.code}
                              </span>
                              <h3 className="mt-2 text-base font-medium leading-snug text-content-primary">
                                {item.name}
                              </h3>
                              <p className="mt-1 flex items-center gap-1.5 text-xs text-content-secondary">
                                <IconFolder
                                  size={14}
                                  stroke={1.25}
                                  aria-hidden="true"
                                  className="shrink-0 text-content-tertiary"
                                />
                                {item.category.name}
                              </p>
                            </div>
                            <StockStatusBadge
                              status={status}
                              className="mt-0.5 shrink-0"
                            />
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-background-secondary px-3.5 py-2.5">
                            <span className="text-xs font-medium text-content-secondary">
                              Persediaan
                            </span>
                            <span className="inline-flex items-baseline gap-1.5">
                              <span
                                className={cn(
                                  "text-base font-semibold tabular-nums",
                                  stockTextClassName(status),
                                )}
                              >
                                {item.stock}
                              </span>
                              <span className="text-sm text-content-secondary">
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
