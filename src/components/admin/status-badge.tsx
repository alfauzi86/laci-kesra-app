import type {
  PermintaanItemStatus,
  PermintaanStatus,
  StockMovementType,
} from "@/generated/prisma/enums";
import { cn } from "@/lib/cn";
import {
  MOVEMENT_TYPE_LABEL,
  PERMINTAAN_ITEM_STATUS_LABEL,
  PERMINTAAN_STATUS_LABEL,
} from "@/lib/admin/shared";

const BASE =
  "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset";

const PERMINTAAN_CLASS: Record<PermintaanStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  PARTIAL: "bg-blue-50 text-blue-700 ring-blue-200",
  APPROVED: "bg-green-50 text-green-700 ring-green-200",
  REJECTED: "bg-red-50 text-red-700 ring-red-200",
  CANCELLED: "bg-neutral-100 text-neutral-600 ring-neutral-200",
};

const ITEM_CLASS: Record<PermintaanItemStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  APPROVED: "bg-green-50 text-green-700 ring-green-200",
  REJECTED: "bg-red-50 text-red-700 ring-red-200",
  UNFULFILLED: "bg-neutral-100 text-neutral-600 ring-neutral-200",
};

const MOVEMENT_CLASS: Record<StockMovementType, string> = {
  IN: "bg-green-50 text-green-700 ring-green-200",
  OUT: "bg-blue-50 text-blue-700 ring-blue-200",
  ADJUSTMENT: "bg-amber-50 text-amber-700 ring-amber-200",
};

export function PermintaanStatusBadge({
  status,
  className,
}: {
  status: PermintaanStatus;
  className?: string;
}) {
  return (
    <span className={cn(BASE, PERMINTAAN_CLASS[status], className)}>
      {PERMINTAAN_STATUS_LABEL[status]}
    </span>
  );
}

export function PermintaanItemStatusBadge({
  status,
  className,
}: {
  status: PermintaanItemStatus;
  className?: string;
}) {
  return (
    <span className={cn(BASE, ITEM_CLASS[status], className)}>
      {PERMINTAAN_ITEM_STATUS_LABEL[status]}
    </span>
  );
}

export function MovementTypeBadge({
  type,
  className,
}: {
  type: StockMovementType;
  className?: string;
}) {
  return (
    <span className={cn(BASE, MOVEMENT_CLASS[type], className)}>
      {MOVEMENT_TYPE_LABEL[type]}
    </span>
  );
}
