"use client";

import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
} from "@tabler/icons-react";
import { cn } from "@/lib/cn";
import { PAGE_SIZE_OPTIONS, type PageSize } from "@/lib/inventory/types";

type PageItem = number | "ellipsis-start" | "ellipsis-end";

export function getPageItems(
  currentPage: number,
  totalPages: number,
): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, "ellipsis-end", totalPages];
  }

  if (currentPage >= totalPages - 3) {
    return [
      1,
      "ellipsis-start",
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "ellipsis-start",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis-end",
    totalPages,
  ];
}

type PaginationProps = {
  page: number;
  totalPages: number;
  perPage: PageSize;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (perPage: PageSize) => void;
  disabled?: boolean;
};

const squareButtonBase =
  "inline-flex size-9 items-center justify-center rounded-lg border text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15 disabled:cursor-not-allowed";

const squareButtonEnabled =
  "border-neutral-200 bg-surface text-neutral-600 hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900";

const squareButtonDisabled =
  "border-neutral-200/70 bg-surface text-neutral-300";

export function Pagination({
  page,
  totalPages,
  perPage,
  total,
  onPageChange,
  onPageSizeChange,
  disabled = false,
}: PaginationProps) {
  if (total <= 0) {
    return null;
  }

  const startItem = (page - 1) * perPage + 1;
  const endItem = Math.min(total, page * perPage);
  const pages = getPageItems(page, totalPages);
  const canGoPrev = !disabled && page > 1;
  const canGoNext = !disabled && page < totalPages;

  return (
    <nav
      aria-label="Navigasi halaman daftar persediaan"
      className="flex flex-col gap-3 border-t border-neutral-200/80 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-6"
    >
      <div className="flex flex-col gap-2 min-[430px]:flex-row min-[430px]:items-center min-[430px]:justify-between min-[430px]:gap-4 lg:justify-start lg:gap-5">
        <p
          role="status"
          aria-live="polite"
          className="text-xs leading-relaxed text-neutral-500 sm:text-sm"
        >
          Menampilkan{" "}
          <span className="font-semibold text-neutral-800 tabular-nums">
            {startItem}&ndash;{endItem}
          </span>{" "}
          dari{" "}
          <span className="font-semibold text-neutral-800 tabular-nums">
            {total}
          </span>{" "}
          barang
        </p>

        <label className="flex shrink-0 items-center gap-2 text-xs text-neutral-500 sm:text-sm">
          <span className="whitespace-nowrap">Baris per halaman</span>
          <span className="relative inline-flex">
            <select
              id="inventory-page-size"
              name="perPage"
              value={perPage}
              disabled={disabled}
              onChange={(event) => {
                const next = Number.parseInt(event.target.value, 10);

                if (
                  (PAGE_SIZE_OPTIONS as readonly number[]).includes(next) &&
                  next !== perPage
                ) {
                  onPageSizeChange(next as PageSize);
                }
              }}
              aria-label="Jumlah baris per halaman"
              className="h-9 appearance-none rounded-lg border border-neutral-200 bg-surface pl-3 pr-8 text-sm font-medium text-neutral-800 shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-colors hover:border-neutral-300 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/15 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {PAGE_SIZE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <IconChevronDown
              size={15}
              stroke={2}
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500"
            />
          </span>
        </label>
      </div>

      {/* Navigasi ringkas untuk ponsel */}
      <div className="flex items-center justify-between gap-3 sm:hidden">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={!canGoPrev}
          aria-label="Halaman sebelumnya"
          className={cn(
            squareButtonBase,
            canGoPrev ? squareButtonEnabled : squareButtonDisabled,
          )}
        >
          <IconChevronLeft size={18} stroke={2} aria-hidden="true" />
        </button>

        <span className="text-xs font-medium text-neutral-600">
          Halaman{" "}
          <span className="font-semibold text-neutral-900 tabular-nums">
            {page}
          </span>{" "}
          dari{" "}
          <span className="font-semibold text-neutral-900 tabular-nums">
            {totalPages}
          </span>
        </span>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={!canGoNext}
          aria-label="Halaman berikutnya"
          className={cn(
            squareButtonBase,
            canGoNext ? squareButtonEnabled : squareButtonDisabled,
          )}
        >
          <IconChevronRight size={18} stroke={2} aria-hidden="true" />
        </button>
      </div>

      {/* Navigasi lengkap untuk tablet dan desktop */}
      <div className="hidden items-center gap-1 sm:flex">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={!canGoPrev}
          aria-label="Halaman pertama"
          className={cn(
            squareButtonBase,
            canGoPrev ? squareButtonEnabled : squareButtonDisabled,
          )}
        >
          <IconChevronsLeft size={18} stroke={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={!canGoPrev}
          aria-label="Halaman sebelumnya"
          className={cn(
            squareButtonBase,
            canGoPrev ? squareButtonEnabled : squareButtonDisabled,
          )}
        >
          <IconChevronLeft size={18} stroke={2} aria-hidden="true" />
        </button>

        <div className="mx-1 flex items-center gap-1">
          {pages.map((item) => {
            if (typeof item !== "number") {
              return (
                <span
                  key={item}
                  aria-hidden="true"
                  className="inline-flex size-9 select-none items-center justify-center text-sm text-neutral-400"
                >
                  &hellip;
                </span>
              );
            }

            const active = item === page;

            return (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                disabled={disabled}
                aria-current={active ? "page" : undefined}
                aria-label={`Halaman ${item}`}
                className={cn(
                  squareButtonBase,
                  "tabular-nums",
                  active
                    ? "border-blue-500 bg-blue-500 font-semibold text-white shadow-[0_2px_6px_rgba(9,104,246,0.28)]"
                    : "border-transparent bg-surface text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
                )}
              >
                {item}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={!canGoNext}
          aria-label="Halaman berikutnya"
          className={cn(
            squareButtonBase,
            canGoNext ? squareButtonEnabled : squareButtonDisabled,
          )}
        >
          <IconChevronRight size={18} stroke={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={!canGoNext}
          aria-label="Halaman terakhir"
          className={cn(
            squareButtonBase,
            canGoNext ? squareButtonEnabled : squareButtonDisabled,
          )}
        >
          <IconChevronsRight size={18} stroke={2} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
