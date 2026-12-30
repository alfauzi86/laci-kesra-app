import { parseInventoryQuery, type RawSearchParams } from "@/lib/inventory/params";
import {
  getInventoryCategories,
  getInventoryPage,
  getInventorySummary,
} from "@/lib/inventory/queries";
import type { InventoryQuery } from "@/lib/inventory/types";
import { InventoryWorkspace } from "./inventory-workspace";

type DashboardDataProps = {
  searchParams: Promise<RawSearchParams>;
};

/**
 * Komponen async yang membaca query string dan data persediaan.
 * Selalu dirender di dalam <Suspense> agar kerangka halaman tetap statis.
 */
export async function DashboardData({ searchParams }: DashboardDataProps) {
  const rawSearchParams = await searchParams;

  const [categories, summary] = await Promise.all([
    getInventoryCategories(),
    getInventorySummary(),
  ]);

  const parsedQuery = parseInventoryQuery(
    rawSearchParams,
    categories.map((category) => category.slug),
  );

  const data = await getInventoryPage(parsedQuery);

  // Gunakan nomor halaman yang sudah dijepit ke rentang valid (mis. page=99).
  const query: InventoryQuery = { ...parsedQuery, page: data.page };

  return (
    <InventoryWorkspace
      categories={categories}
      summary={summary}
      query={query}
      data={data}
    />
  );
}
