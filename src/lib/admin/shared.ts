import type {
  PermintaanItemStatus,
  PermintaanStatus,
  StockMovementType,
} from "@/generated/prisma/enums";

const JAKARTA_TIME_ZONE = "Asia/Jakarta";

export const PERMINTAAN_STATUS_LABEL: Record<PermintaanStatus, string> = {
  PENDING: "Menunggu",
  PARTIAL: "Diproses sebagian",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  CANCELLED: "Dibatalkan",
};

export const PERMINTAAN_ITEM_STATUS_LABEL: Record<
  PermintaanItemStatus,
  string
> = {
  PENDING: "Menunggu",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  UNFULFILLED: "Tidak terpenuhi",
};

export const MOVEMENT_TYPE_LABEL: Record<StockMovementType, string> = {
  IN: "Barang Masuk",
  OUT: "Barang Keluar",
  ADJUSTMENT: "Penyesuaian",
};

export const REPORT_TYPE_LABEL = {
  stok: "Laporan Stok",
  masuk: "Laporan Barang Masuk",
  keluar: "Laporan Barang Keluar",
  permintaan: "Laporan Permintaan",
} as const;

export type ReportType = keyof typeof REPORT_TYPE_LABEL;

export const REPORT_TYPES: ReportType[] = [
  "stok",
  "masuk",
  "keluar",
  "permintaan",
];

export function isReportType(value: string | undefined): value is ReportType {
  return REPORT_TYPES.includes(value as ReportType);
}

export function formatDateId(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTimeId(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatIsoDateId(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function firstDayOfMonthIso(today: string): string {
  return `${today.slice(0, 7)}-01`;
}

export function getStringParam(
  value: string | string[] | undefined,
): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}
