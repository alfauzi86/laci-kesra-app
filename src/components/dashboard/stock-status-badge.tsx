import {
  IconAlertTriangle,
  IconCircleCheck,
  IconCircleX,
} from "@tabler/icons-react";
import { cn } from "@/lib/cn";
import {
  STOCK_STATUS_LABEL,
  type StockStatus,
} from "@/lib/inventory/types";

const STATUS_STYLES: Record<
  StockStatus,
  { className: string; Icon: typeof IconCircleCheck }
> = {
  tersedia: {
    className: "bg-green-100 text-green-700 ring-green-200",
    Icon: IconCircleCheck,
  },
  menipis: {
    className: "bg-yellow-100 text-yellow-700 ring-yellow-200",
    Icon: IconAlertTriangle,
  },
  habis: {
    className: "bg-red-100 text-red-700 ring-red-200",
    Icon: IconCircleX,
  },
};

type StockStatusBadgeProps = {
  status: StockStatus;
  className?: string;
};

/**
 * Label status selalu disertai ikon dan teks, tidak hanya warna,
 * agar tetap terbaca oleh pengguna dengan keterbatasan penglihatan warna.
 */
export function StockStatusBadge({
  status,
  className,
}: StockStatusBadgeProps) {
  const { className: palette, Icon } = STATUS_STYLES[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold leading-none ring-1 ring-inset",
        palette,
        className,
      )}
    >
      <Icon size={14} stroke={2.2} aria-hidden="true" />
      {STOCK_STATUS_LABEL[status]}
    </span>
  );
}
