import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { IconPackage, IconSearch } from "@tabler/icons-react";
import { AdminPagination } from "@/components/admin/pagination";
import { ItemManager } from "@/components/admin/item-manager";
import {
  adminBtnPrimary,
  adminCardClass,
  adminInputClass,
} from "@/components/admin/styles";
import {
  getAdminCategories,
  getAdminItemListData,
  getAdminUnits,
  getItemSelectOptions,
} from "@/lib/admin/queries/inventory";
import { getStringParam } from "@/lib/admin/shared";
import type { RawSearchParams } from "@/lib/inventory/params";
import { todayIso } from "@/lib/permintaan/date";

export const metadata: Metadata = {
  title: "Kelola Barang",
};

const PER_PAGE = 10;
type StatusFilter = "active" | "inactive" | "all";

type BarangPageProps = {
  searchParams: Promise<RawSearchParams>;
};

export default function AdminBarangPage({ searchParams }: BarangPageProps) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BarangContent searchParams={searchParams} />
    </Suspense>
  );
}

async function BarangContent({ searchParams }: BarangPageProps) {
  const raw = await searchParams;
  const q = getStringParam(raw.q).trim().slice(0, 80);
  const rawStatus = getStringParam(raw.status);
  const status: StatusFilter =
    rawStatus === "inactive" || rawStatus === "all" ? rawStatus : "active";
  const parsedPage = Number.parseInt(getStringParam(raw.page), 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [categories, units, itemOptions] = await Promise.all([
    getAdminCategories(),
    getAdminUnits(),
    getItemSelectOptions(),
  ]);

  const rawCategory = getStringParam(raw.kategori);
  const category =
    rawCategory && categories.some((item) => item.slug === rawCategory)
      ? rawCategory
      : null;

  const data = await getAdminItemListData({
    q,
    category,
    status,
    page,
    perPage: PER_PAGE,
  });

  const today = todayIso();

  return (
    <section className={`${adminCardClass} overflow-hidden`}>
      <div className="border-b border-neutral-200/80 px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
          >
            <IconPackage size={20} stroke={1.9} />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900">
              Manajemen Barang
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-neutral-500 sm:text-sm">
              Tambah dan ubah data barang, atur kategori, serta catat barang
              masuk dan keluar.
            </p>
          </div>
        </div>
      </div>

      <div className="border-b border-neutral-200/80 px-4 py-3.5 sm:px-5">
        <form
          method="get"
          action="/admin/barang"
          className="grid gap-2.5 md:grid-cols-[minmax(0,1fr)_200px_160px_auto]"
        >
          <div className="relative">
            <label htmlFor="barang-search" className="sr-only">
              Cari barang
            </label>
            <IconSearch
              size={17}
              stroke={1.9}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
            />
            <input
              id="barang-search"
              name="q"
              defaultValue={q}
              placeholder="Cari nama atau kode barang"
              maxLength={80}
              className={`${adminInputClass} pl-10`}
            />
          </div>

          <div>
            <label htmlFor="barang-kategori" className="sr-only">
              Filter kategori
            </label>
            <select
              id="barang-kategori"
              name="kategori"
              defaultValue={category ?? ""}
              className={adminInputClass}
            >
              <option value="">Semua kategori</option>
              {categories.map((item) => (
                <option key={item.id} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="barang-status" className="sr-only">
              Filter status barang
            </label>
            <select
              id="barang-status"
              name="status"
              defaultValue={status}
              className={adminInputClass}
            >
              <option value="active">Barang aktif</option>
              <option value="inactive">Barang nonaktif</option>
              <option value="all">Semua barang</option>
            </select>
          </div>

          <div className="flex gap-2">
            <button type="submit" className={adminBtnPrimary}>
              Terapkan
            </button>
            {q || category || status !== "active" ? (
              <Link
                href="/admin/barang"
                className="inline-flex h-10 items-center justify-center rounded-[10px] px-3 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
              >
                Reset
              </Link>
            ) : null}
          </div>
        </form>
      </div>

      <ItemManager
        items={data.rows}
        categories={categories}
        units={units}
        itemOptions={itemOptions}
        today={today}
      />

      <AdminPagination
        basePath="/admin/barang"
        params={{
          q: q || undefined,
          kategori: category ?? undefined,
          status: status === "active" ? undefined : status,
        }}
        page={data.page}
        totalPages={data.totalPages}
        total={data.total}
        label="barang"
      />
    </section>
  );
}

function PageSkeleton() {
  return (
    <div aria-hidden="true" className="h-[32rem] animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70" />
  );
}
