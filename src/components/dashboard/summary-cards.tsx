"use client";

import { Card } from "@idds/react";
import {
  IconAlertTriangle,
  IconCircleCheck,
  IconCircleX,
  IconPackages,
} from "@tabler/icons-react";
import type { InventorySummary } from "@/lib/inventory/types";

export function SummaryCards({ summary, categoryCount }: { summary: InventorySummary; categoryCount: number }) {
  const cards = [
    { label: "Total jenis barang", value: summary.total, detail: `${categoryCount} kategori`, Icon: IconPackages, color: "bg-blue-100 text-blue-600" },
    { label: "Stok tersedia", value: summary.available, detail: "Jenis barang tersedia", Icon: IconCircleCheck, color: "bg-green-100 text-green-700" },
    { label: "Stok menipis", value: summary.low, detail: "Perlu ditambah", Icon: IconAlertTriangle, color: "bg-yellow-100 text-yellow-700" },
    { label: "Stok habis", value: summary.out, detail: "Tidak ada stok", Icon: IconCircleX, color: "bg-red-100 text-red-700" },
  ];

  return (
    <section aria-label="Ringkasan stok persediaan">
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {cards.map(({ label, value, detail, Icon, color }) => (
          <li key={label} className="min-w-0">
            <Card className="h-full w-full">
              <div className="flex w-full flex-col">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-sm font-medium text-content-secondary">{label}</h2>
                  <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-lg ${color}`}>
                    <Icon size={20} stroke={1.5} />
                  </span>
                </div>
                <p className="mt-3 text-3xl font-bold leading-tight text-content-primary tabular-nums">{value}</p>
                <p className="mt-1 text-xs text-content-secondary">{detail}</p>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
