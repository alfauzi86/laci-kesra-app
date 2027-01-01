"use client";

import { Badge } from "@idds/react";
import { IconAlertTriangle, IconCircleCheck, IconCircleX } from "@tabler/icons-react";
import { STOCK_STATUS_LABEL, type StockStatus } from "@/lib/inventory/types";

const STATUS_STYLES = {
  tersedia: { variant: "success", Icon: IconCircleCheck },
  menipis: { variant: "warning", Icon: IconAlertTriangle },
  habis: { variant: "error", Icon: IconCircleX },
} as const;

export function StockStatusBadge({ status, className }: { status: StockStatus; className?: string }) {
  const { variant, Icon } = STATUS_STYLES[status];
  return (
    <Badge variant={variant} size="md" className={className} prefixIcon={<Icon size={14} stroke={1.25} aria-hidden="true" />}>
      {STOCK_STATUS_LABEL[status]}
    </Badge>
  );
}
