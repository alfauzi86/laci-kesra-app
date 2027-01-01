"use client";

import { useMemo } from "react";
import { SelectDropdown } from "@idds/react";
import { IconCategory } from "@tabler/icons-react";
import type { InventoryCategory } from "@/lib/inventory/types";

type CategorySelectProps = {
  categories: InventoryCategory[];
  totalItems: number;
  value: string | null;
  onChange: (slug: string | null) => void;
};

export function CategorySelect({
  categories,
  totalItems,
  value,
  onChange,
}: CategorySelectProps) {
  const options = useMemo(
    () => [
      { value: "", label: "Semua kategori" },
      ...categories.map((category) => ({
        value: category.slug,
        label: category.name,
      })),
    ],
    [categories],
  );

  return (
    <div
      className="min-w-0 flex-1 md:w-60 md:flex-none xl:w-64"
      aria-label={`Filter kategori, ${totalItems} jenis barang`}
    >
      <SelectDropdown
        options={options}
        selected={value ?? ""}
        onSelect={(selectedValue) =>
          onChange(
            typeof selectedValue === "string" && selectedValue !== ""
              ? selectedValue
              : null,
          )
        }
        placeholder="Semua kategori"
        width="100%"
        size="lg"
        searchable={false}
        prefixNode={
          <IconCategory
            size={20}
            stroke={1.5}
            aria-hidden="true"
            className="shrink-0 text-content-secondary"
          />
        }
      />
    </div>
  );
}
