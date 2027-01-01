"use client";

import { Badge } from "@idds/react";
import type {
  PermintaanItemStatus,
  PermintaanStatus,
  StockMovementType,
} from "@/generated/prisma/enums";
import {
  MOVEMENT_TYPE_LABEL,
  PERMINTAAN_ITEM_STATUS_LABEL,
  PERMINTAAN_STATUS_LABEL,
} from "@/lib/admin/shared";

type BadgeVariant = "brand" | "info" | "warning" | "success" | "error" | "neutral";

const PERMINTAAN_VARIANT: Record<PermintaanStatus, BadgeVariant> = {
  PENDING: "warning",
  PARTIAL: "info",
  APPROVED: "success",
  REJECTED: "error",
  CANCELLED: "neutral",
};

const ITEM_VARIANT: Record<PermintaanItemStatus, BadgeVariant> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "error",
  UNFULFILLED: "neutral",
};

const MOVEMENT_VARIANT: Record<StockMovementType, BadgeVariant> = {
  IN: "success",
  OUT: "info",
  ADJUSTMENT: "warning",
};

function StatusBadge({
  label,
  variant,
  className,
}: {
  label: string;
  variant: BadgeVariant;
  className?: string;
}) {
  return (
    <Badge variant={variant} size="md" className={className}>
      {label}
    </Badge>
  );
}

export function PermintaanStatusBadge({
  status,
  className,
}: {
  status: PermintaanStatus;
  className?: string;
}) {
  return (
    <StatusBadge
      label={PERMINTAAN_STATUS_LABEL[status]}
      variant={PERMINTAAN_VARIANT[status]}
      className={className}
    />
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
    <StatusBadge
      label={PERMINTAAN_ITEM_STATUS_LABEL[status]}
      variant={ITEM_VARIANT[status]}
      className={className}
    />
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
    <StatusBadge
      label={MOVEMENT_TYPE_LABEL[type]}
      variant={MOVEMENT_VARIANT[type]}
      className={className}
    />
  );
}
