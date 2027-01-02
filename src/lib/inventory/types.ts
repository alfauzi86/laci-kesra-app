export const STOCK_STATUSES = ["tersedia", "menipis", "habis"] as const;

export type StockStatus = (typeof STOCK_STATUSES)[number];

export const STOCK_STATUS_LABEL: Record<StockStatus, string> = {
  tersedia: "Tersedia",
  menipis: "Menipis",
  habis: "Habis",
};

export const DEFAULT_PAGE_SIZE = 30;
export const PAGE_SIZE_OPTIONS = [10, 20, 30, 50] as const;

export type PageSize = (typeof PAGE_SIZE_OPTIONS)[number];

export type InventoryCategory = {
  slug: string;
  name: string;
  itemCount?: number;
};

export type InventoryItem = {
  id: string;
  code: string;
  name: string;
  unit: string;
  stock: number;
  minimumStock: number;
  category: {
    slug: string;
    name: string;
  };
};

export type InventorySummary = {
  total: number;
  available: number;
  low: number;
  out: number;
};

export type InventoryQuery = {
  q: string;
  category: string | null;
  page: number;
  perPage: PageSize;
};

export type InventoryPage = {
  items: InventoryItem[];
  total: number;
  page: number;
  totalPages: number;
  perPage: PageSize;
};

export type SeedCategory = {
  slug: string;
  name: string;
};

export type SeedItem = {
  code: string;
  name: string;
  categorySlug: string;
  unit: string;
  stock: number;
  minimumStock: number;
};
