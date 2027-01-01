"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, SelectDropdown, TextField } from "@idds/react";
import {
  IconCheck,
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
        <p className="text-sm leading-relaxed text-content-secondary">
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
            />
          </div>

          <div className="sm:w-56 sm:shrink-0">
            <SelectDropdown
              label="Kategori"
              options={[
                { value: "", label: "Semua kategori" },
                ...categories.map((category) => ({
                  value: category.slug,
                  label: category.name,
                })),
              ]}
              selected={categorySlug}
              onSelect={(selectedValue) =>
                setCategorySlug(typeof selectedValue === "string" ? selectedValue : "")
              }
              placeholder="Semua kategori"
              width="100%"
              size="lg"
              searchable={false}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <p
            role="status"
            aria-live="polite"
            className="text-xs font-medium text-content-secondary"
          >
            {filteredItems.length} barang ditemukan
          </p>
          <p className="text-xs text-content-secondary">
            Stok habis tidak dapat dipilih
          </p>
        </div>

        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-stroke-primary bg-background-secondary px-4 py-10 text-center">
            <span className="grid size-12 place-items-center rounded-xl bg-surface text-content-tertiary ring-1 ring-stroke-primary">
              <IconPackage size={22} stroke={1.7} aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-content-primary">
              Barang tidak ditemukan
            </p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-content-secondary">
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
                        ? "cursor-not-allowed border-stroke-primary bg-background-secondary/70"
                        : "border-stroke-primary bg-surface hover:border-blue-300 hover:bg-blue-50/40",
                      sudahDitambahkan && "border-blue-200 bg-blue-50/50",
                    )}
                  >
                    <span className="shrink-0">
                      <span className="inline-flex items-center rounded-md border border-stroke-primary bg-background-secondary px-2 py-1 tabular-nums text-xs font-medium text-content-secondary">
                        {item.code}
                      </span>
                    </span>

                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block truncate text-sm font-semibold leading-snug",
                          disabled ? "text-content-secondary" : "text-content-primary",
                        )}
                      >
                        {item.name}
                      </span>
                      <span className="mt-1 block text-xs text-content-secondary">
                        {item.category.name} &middot; Sisa stok:{" "}
                        <span
                          className={cn(
                            "font-semibold tabular-nums",
                            stokHabis
                              ? "text-red-600"
                              : status === "menipis"
                                ? "text-yellow-700"
                                : "text-content-secondary",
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

        <div className="flex items-center justify-between gap-3 border-t border-stroke-primary pt-3.5">
          <p className="text-xs text-content-secondary">
            {selectedItemIds.size > 0
              ? `${selectedItemIds.size} barang sudah ada di daftar permintaan`
              : "Belum ada barang yang dipilih"}
          </p>
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-blue-500 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-600 dark:hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20"
          >
            Selesai
          </button>
        </div>
      </div>
    </Modal>
  );
}
