import {
  IconAlertTriangle,
  IconCircleCheck,
  IconCircleX,
  IconPackages,
} from "@tabler/icons-react";
import { cn } from "@/lib/cn";
import type { InventorySummary } from "@/lib/inventory/types";

type SummaryCardsProps = {
  summary: InventorySummary;
  categoryCount: number;
};

type SummaryCard = {
  key: string;
  label: string;
  value: number;
  iconTileClassName: string;
  Icon: typeof IconPackages;
  footer: string;
  bar:
    | { type: "single"; percent: number; fillClassName: string }
    | { type: "composition" };
};

function toPercent(value: number, total: number): number {
  if (total <= 0) {
    return 0;
  }

  return Math.round((value / total) * 100);
}

export function SummaryCards({ summary, categoryCount }: SummaryCardsProps) {
  const total = summary.total;

  const cards: SummaryCard[] = [
    {
      key: "total",
      label: "Total Jenis Barang",
      value: summary.total,
      Icon: IconPackages,
      iconTileClassName: "bg-blue-100 text-blue-600",
      footer: `Tersebar dalam ${categoryCount} kategori`,
      bar: { type: "composition" },
    },
    {
      key: "tersedia",
      label: "Stok Tersedia",
      value: summary.available,
      Icon: IconCircleCheck,
      iconTileClassName: "bg-green-100 text-green-700",
      footer: `${toPercent(summary.available, total)}% dari total barang`,
      bar: {
        type: "single",
        percent: toPercent(summary.available, total),
        fillClassName: "bg-green-500",
      },
    },
    {
      key: "menipis",
      label: "Stok Menipis",
      value: summary.low,
      Icon: IconAlertTriangle,
      iconTileClassName: "bg-yellow-100 text-yellow-700",
      footer: `${toPercent(summary.low, total)}% perlu ditambah`,
      bar: {
        type: "single",
        percent: toPercent(summary.low, total),
        fillClassName: "bg-yellow-400",
      },
    },
    {
      key: "habis",
      label: "Stok Habis",
      value: summary.out,
      Icon: IconCircleX,
      iconTileClassName: "bg-red-100 text-red-700",
      footer: `${toPercent(summary.out, total)}% tidak ada stok`,
      bar: {
        type: "single",
        percent: toPercent(summary.out, total),
        fillClassName: "bg-red-500",
      },
    },
  ];

  return (
    <section aria-label="Ringkasan stok persediaan">
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {cards.map((card) => (
          <li key={card.key}>
            <article className="flex h-full flex-col rounded-2xl border border-neutral-200/80 bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow duration-200 hover:shadow-[0_8px_24px_-12px_rgba(16,24,40,0.16)] sm:p-5">
              <div className="flex items-start justify-between gap-2 sm:gap-3">
                <h2 className="mt-0.5 min-h-[2.75em] text-xs font-medium leading-snug text-neutral-600 sm:min-h-0 sm:text-[13px]">
                  {card.label}
                </h2>
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-lg sm:size-10 sm:rounded-xl",
                    card.iconTileClassName,
                  )}
                >
                  <card.Icon
                    size={20}
                    stroke={1.9}
                    className="size-[17px] sm:size-[21px]"
                  />
                </span>
              </div>

              <p className="mt-2.5 text-[28px] font-bold leading-none tracking-[-0.03em] text-neutral-900 tabular-nums sm:mt-3 sm:text-[34px]">
                {card.value}
              </p>

              <div className="mt-3.5 sm:mt-4">
                {card.bar.type === "composition" ? (
                  total > 0 ? (
                    <div
                      role="img"
                      aria-label={`${summary.available} tersedia, ${summary.low} menipis, ${summary.out} habis`}
                      className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-neutral-100"
                    >
                      {summary.available > 0 ? (
                        <span
                          className="h-full rounded-full bg-green-500"
                          style={{
                            width: `${(summary.available / total) * 100}%`,
                          }}
                        />
                      ) : null}
                      {summary.low > 0 ? (
                        <span
                          className="h-full rounded-full bg-yellow-400"
                          style={{ width: `${(summary.low / total) * 100}%` }}
                        />
                      ) : null}
                      {summary.out > 0 ? (
                        <span
                          className="h-full rounded-full bg-red-500"
                          style={{ width: `${(summary.out / total) * 100}%` }}
                        />
                      ) : null}
                    </div>
                  ) : (
                    <div className="h-1.5 w-full rounded-full bg-neutral-100" />
                  )
                ) : (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
                    <span
                      className={cn(
                        "block h-full rounded-full",
                        card.bar.fillClassName,
                      )}
                      style={{ width: `${card.bar.percent}%` }}
                    />
                  </div>
                )}
              </div>

              <p className="mt-2.5 text-[11px] leading-snug text-neutral-500 sm:text-xs">
                {card.footer}
              </p>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
