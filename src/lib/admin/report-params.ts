import {
  firstDayOfMonthIso,
  isReportType,
  type ReportType,
} from "./shared";
import { isValidIsoDate, todayIso } from "@/lib/permintaan/date";

export type ReportQuery = {
  type: ReportType;
  dari: string;
  sampai: string;
  category: string | null;
};

type SearchParamsInput =
  | URLSearchParams
  | Record<string, string | string[] | undefined>;

function readParam(input: SearchParamsInput, key: string): string {
  if (input instanceof URLSearchParams) {
    return (input.get(key) ?? "").trim();
  }

  const value = input[key];
  return (Array.isArray(value) ? (value[0] ?? "") : (value ?? "")).trim();
}

export function parseReportQuery(input: SearchParamsInput): ReportQuery {
  const today = todayIso();
  const rawType = readParam(input, "jenis");
  const type: ReportType = isReportType(rawType) ? rawType : "stok";

  let dari = readParam(input, "dari");
  let sampai = readParam(input, "sampai");

  if (!isValidIsoDate(dari)) {
    dari = firstDayOfMonthIso(today);
  }

  if (!isValidIsoDate(sampai)) {
    sampai = today;
  }

  if (dari > sampai) {
    [dari, sampai] = [sampai, dari];
  }

  const category = readParam(input, "kategori") || null;

  return { type, dari, sampai, category };
}

export function buildReportHref(query: ReportQuery, patch: Partial<ReportQuery> = {}) {
  const next = { ...query, ...patch };
  const params = new URLSearchParams();
  params.set("jenis", next.type);
  params.set("dari", next.dari);
  params.set("sampai", next.sampai);

  if (next.category) {
    params.set("kategori", next.category);
  }

  return `/admin/laporan?${params.toString()}`;
}

export function buildReportExportHref(query: ReportQuery) {
  const params = new URLSearchParams();
  params.set("jenis", query.type);
  params.set("dari", query.dari);
  params.set("sampai", query.sampai);

  if (query.category) {
    params.set("kategori", query.category);
  }

  return `/api/admin/laporan/excel?${params.toString()}`;
}
