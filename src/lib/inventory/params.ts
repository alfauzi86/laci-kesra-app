import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  type InventoryQuery,
  type PageSize,
} from "./types";

export type RawSearchParams = Record<string, string | string[] | undefined>;

const MAX_SEARCH_LENGTH = 80;

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return value ?? "";
}

function isPageSize(value: number): value is PageSize {
  return (PAGE_SIZE_OPTIONS as readonly number[]).includes(value);
}

/**
 * Menormalkan query string menjadi state pencarian yang aman dan konsisten.
 * Nilai yang tidak valid diabaikan, bukan ditampilkan sebagai error.
 */
export function parseInventoryQuery(
  raw: RawSearchParams,
  validCategorySlugs: readonly string[],
): InventoryQuery {
  const q = firstValue(raw.q).trim().slice(0, MAX_SEARCH_LENGTH);
  const rawCategory = firstValue(raw.kategori).trim();
  const category = validCategorySlugs.includes(rawCategory) ? rawCategory : null;

  const parsedPage = Number.parseInt(firstValue(raw.page), 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const parsedPerPage = Number.parseInt(firstValue(raw.perPage), 10);
  const perPage = isPageSize(parsedPerPage) ? parsedPerPage : DEFAULT_PAGE_SIZE;

  return { q, category, page, perPage };
}

/**
 * Membentuk URL state pencarian. Parameter default tidak ditulis agar URL tetap
 * ringkas dan mudah dibagikan.
 */
export function buildInventoryHref(
  pathname: string,
  query: InventoryQuery,
): string {
  const params = new URLSearchParams();

  const keyword = query.q.trim();

  if (keyword) {
    params.set("q", keyword);
  }

  if (query.category) {
    params.set("kategori", query.category);
  }

  if (query.page > 1) {
    params.set("page", String(query.page));
  }

  if (query.perPage !== DEFAULT_PAGE_SIZE) {
    params.set("perPage", String(query.perPage));
  }

  const search = params.toString();

  return search ? `${pathname}?${search}` : pathname;
}
