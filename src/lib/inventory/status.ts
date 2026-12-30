import type { InventorySummary, StockStatus } from "./types";

/**
 * Status stok selalu diturunkan dari data, tidak disimpan terpisah:
 * - stok 0              -> habis
 * - stok <= batas min.  -> menipis
 * - stok > batas min.   -> tersedia
 */
export function getStockStatus(stock: number, minimumStock: number): StockStatus {
  if (stock <= 0) {
    return "habis";
  }

  if (stock <= Math.max(0, minimumStock)) {
    return "menipis";
  }

  return "tersedia";
}

export function summarizeStock(
  items: ReadonlyArray<{ stock: number; minimumStock: number }>,
): InventorySummary {
  const summary: InventorySummary = {
    total: items.length,
    available: 0,
    low: 0,
    out: 0,
  };

  for (const item of items) {
    const status = getStockStatus(item.stock, item.minimumStock);

    if (status === "tersedia") {
      summary.available += 1;
    } else if (status === "menipis") {
      summary.low += 1;
    } else {
      summary.out += 1;
    }
  }

  return summary;
}
