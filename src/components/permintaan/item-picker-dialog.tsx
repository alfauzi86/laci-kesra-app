"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, TextField } from "@idds/react";
import {
  IconCheck,
  IconChevronDown,
  IconPackage,
  IconSearch,
} from "@tabler/icons-react";
import { cn } from "@/lib/cn";
import { getStockStatus } from "@/lib/inventory/status";
import type {
  PermintaanCategory,
  PermintaanItemOption,
} from "@/lib/permintaan/types";
import { StockStatusBadge } from "@/components/dashboard/stock-status-badge";

type ItemPickerDialogProps = {
  open: boolean;
  onClose: () => void;
  items: PermintaanItemOption[];
  categories: PermintaanCategory[];
  selectedItemIds: ReadonlySet<string>;
  onAdd: (itemId: string) => void;
};

export function ItemPickerDialog({
  open,
  onClose,
  items,
  categories,
  selectedItemIds,
  onAdd,
}: ItemPickerDialogProps) {
  const [search, setSearch] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  function handleClose() {
    setSearch("");
    setCategorySlug("");
    onClose();
  }

  // Arahkan fokus ke kotak pencarian setiap kali dialog dibuka.
  useEffect(() => {
    if (!open) {
      return;
    }

    const timer = window.setTimeout(() => {
      searchRef.current?.focus();
    }, 80);

    return () => window.clearTimeout(timer);
  }, [open]);

  const keyword = search.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (categorySlug && item.category.slug !== categorySlug) {
        return false;
      }

      if (!keyword) {
        return true;
      }

      return (
        item.name.toLowerCase().includes(keyword) ||
        item.code.toLowerCase().includes(keyword)
      );
    });
  }, [items, categorySlug, keyword]);

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Tambah Barang"
      size="lg"
      paddingBody="20px 24px"
      bodyClassName="permintaan-picker-modal__body"
    >
      <div className="flex flex-col gap-3.5">
        <p className="text-sm leading-relaxed text-neutral-600">
          Cari barang berdasarkan nama atau kode, lalu klik untuk menambahkan
          ke daftar permintaan.
        </p>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <TextField
              ref={searchRef}
              id="permintaan-item-search"
              label="Cari barang"
              value={search}
              onChange={(value) => setSearch(value)}
              onClear={() => setSearch("")}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                }
              }}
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
          </div>

          <div className="sm:w-56 sm:shrink-0">
            <label
              htmlFor="permintaan-item-category"
              className="mb-2 block text-sm font-medium text-neutral-800"
            >
              Kategori
            </label>
            <div className="relative">
              <select
                id="permintaan-item-category"
                value={categorySlug}
                onChange={(event) => setCategorySlug(event.target.value)}
                className="h-11 w-full appearance-none rounded-[10px] border border-neutral-200 bg-surface pl-3.5 pr-9 text-sm font-medium text-neutral-800 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-colors hover:border-neutral-300 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/15"
              >
                <option value="">Semua kategori</option>
                {categories.map((category) => (
                  <option key={category.slug} value={category.slug}>
                    {category.name}
                  </option>
                ))}
              </select>
              <IconChevronDown
                size={17}
                stroke={2}
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <p
            role="status"
            aria-live="polite"
            className="text-xs font-medium text-neutral-500"
          >
            {filteredItems.length} barang ditemukan
          </p>
          <p className="text-xs text-neutral-500">
            Stok habis tidak dapat dipilih
          </p>
        </div>

        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-neutral-200/80 bg-neutral-50/60 px-4 py-10 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-surface text-neutral-400 ring-1 ring-neutral-200">
              <IconPackage size={22} stroke={1.7} aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-neutral-800">
              Barang tidak ditemukan
            </p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-neutral-500">
              Coba kata kunci lain atau pilih kategori yang berbeda.
            </p>
          </div>
        ) : (
          <ul className="max-h-[min(46vh,360px)] space-y-2 overflow-y-auto overscroll-contain pr-1">
            {filteredItems.map((item) => {
              const sudahDitambahkan = selectedItemIds.has(item.id);
              const stokHabis = item.stock <= 0;
              const disabled = sudahDitambahkan || stokHabis;
              const status = getStockStatus(item.stock, item.minimumStock);

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onAdd(item.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15",
                      disabled
                        ? "cursor-not-allowed border-neutral-200/70 bg-neutral-50/70"
                        : "border-neutral-200 bg-surface hover:border-blue-300 hover:bg-blue-50/40",
                      sudahDitambahkan && "border-blue-200 bg-blue-50/50",
                    )}
                  >
                    <span className="shrink-0">
                      <span className="inline-flex items-center rounded-md border border-neutral-200/70 bg-neutral-50 px-2 py-1 font-mono text-[11px] font-medium tracking-tight text-neutral-700">
                        {item.code}
                      </span>
                    </span>

                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block truncate text-sm font-semibold leading-snug",
                          disabled ? "text-neutral-500" : "text-neutral-900",
                        )}
                      >
                        {item.name}
                      </span>
                      <span className="mt-1 block text-xs text-neutral-500">
                        {item.category.name} &middot; Sisa stok:{" "}
                        <span
                          className={cn(
                            "font-semibold tabular-nums",
                            stokHabis
                              ? "text-red-600"
                              : status === "menipis"
                                ? "text-yellow-700"
                                : "text-neutral-700",
                          )}
                        >
                          {item.stock} {item.unit}
                        </span>
                      </span>
                    </span>

                    <span className="shrink-0">
                      {sudahDitambahkan ? (
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold leading-none text-blue-700 ring-1 ring-inset ring-blue-200">
                          <IconCheck
                            size={14}
                            stroke={2.2}
                            aria-hidden="true"
                          />
                          Ditambahkan
                        </span>
                      ) : (
                        <StockStatusBadge status={status} />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-neutral-200/80 pt-3.5">
          <p className="text-xs text-neutral-500">
            {selectedItemIds.size > 0
              ? `${selectedItemIds.size} barang sudah ada di daftar permintaan`
              : "Belum ada barang yang dipilih"}
          </p>
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-[10px] bg-blue-500 px-5 text-sm font-semibold text-white shadow-[0_2px_6px_rgba(9,104,246,0.24)] transition-colors hover:bg-blue-600 dark:hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20"
          >
            Selesai
          </button>
        </div>
      </div>
    </Modal>
  );
}
