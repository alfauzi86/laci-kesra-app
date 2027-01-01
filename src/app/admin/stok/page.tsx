import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { IconHistory } from "@tabler/icons-react";
import { AdminPagination } from "@/components/admin/pagination";
import { MovementTypeBadge } from "@/components/admin/status-badge";
import { StockMovementActions } from "@/components/admin/stock-movement-actions";
import {
  adminBtnPrimary,
  adminCardClass,
  adminInputClass,
  adminTableClass,
  adminTdClass,
  adminThClass,
} from "@/components/admin/styles";
import {
  getAdminCategories,
  getItemSelectOptions,
  getStockMovementListData,
} from "@/lib/admin/queries/inventory";
import { formatDateId, formatNumber, getStringParam } from "@/lib/admin/shared";
import type { RawSearchParams } from "@/lib/inventory/params";
import { isValidIsoDate, todayIso } from "@/lib/permintaan/date";

export const metadata: Metadata = {
  title: "Riwayat Stok",
};

const PER_PAGE = 15;

type StokPageProps = {
  searchParams: Promise<RawSearchParams>;
};

export default function AdminStokPage({ searchParams }: StokPageProps) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <StokContent searchParams={searchParams} />
    </Suspense>
  );
}

async function StokContent({ searchParams }: StokPageProps) {
  const raw = await searchParams;
  const rawType = getStringParam(raw.type).toUpperCase();
  const type =
    rawType === "IN" || rawType === "OUT" || rawType === "ADJUSTMENT"
      ? rawType
      : "ALL";
  const rawCategory = getStringParam(raw.kategori).trim();
  const rawItem = getStringParam(raw.item).trim();
  let dari = getStringParam(raw.dari).trim();
  let sampai = getStringParam(raw.sampai).trim();

  if (!isValidIsoDate(dari)) dari = "";
  if (!isValidIsoDate(sampai)) sampai = "";

  if (dari && sampai && dari > sampai) {
    [dari, sampai] = [sampai, dari];
  }

  const parsedPage = Number.parseInt(getStringParam(raw.page), 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [data, itemOptions, categories] = await Promise.all([
    getStockMovementListData({
      type,
      category: rawCategory || null,
      itemId: rawItem || null,
      dari: dari || null,
      sampai: sampai || null,
      page,
      perPage: PER_PAGE,
    }),
    getItemSelectOptions(),
    getAdminCategories(),
  ]);

  const category = categories.some((row) => row.slug === rawCategory)
    ? rawCategory
    : "";
  const itemId = itemOptions.some((row) => row.id === rawItem) ? rawItem : "";
  const today = todayIso();

  return (
    <section className={`${adminCardClass} overflow-hidden`}>
      <div className="border-b border-neutral-200/80 px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
            >
              <IconHistory size={20} stroke={1.9} />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900">
                Barang Masuk &amp; Keluar
              </h2>
              <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-neutral-500 sm:text-sm">
                Catat transaksi stok manual dan lihat riwayatnya. Barang keluar
                dari permintaan yang disetujui tercatat otomatis.
              </p>
            </div>
          </div>

          <StockMovementActions items={itemOptions} today={today} />
        </div>
      </div>

      <div className="border-b border-neutral-200/80 px-4 py-3.5 sm:px-5">
        <form
          method="get"
          action="/admin/stok"
          className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[150px_170px_1fr_1fr_1fr_auto]"
        >
          <div>
            <label htmlFor="stok-type" className="sr-only">
              Jenis transaksi
            </label>
            <select
              id="stok-type"
              name="type"
              defaultValue={type}
              className={adminInputClass}
            >
              <option value="ALL">Semua transaksi</option>
              <option value="IN">Barang masuk</option>
              <option value="OUT">Barang keluar</option>
              <option value="ADJUSTMENT">Penyesuaian</option>
            </select>
          </div>
          <div>
            <label htmlFor="stok-kategori" className="sr-only">
              Kategori barang
            </label>
            <select
              id="stok-kategori"
              name="kategori"
              defaultValue={category}
              className={adminInputClass}
            >
              <option value="">Semua kategori</option>
              {categories.map((row) => (
                <option key={row.id} value={row.slug}>
                  {row.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="stok-item" className="sr-only">
              Barang
            </label>
            <select
              id="stok-item"
              name="item"
              defaultValue={itemId}
              className={adminInputClass}
            >
              <option value="">Semua barang</option>
              {itemOptions.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.code} — {row.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="stok-dari" className="sr-only">
              Dari tanggal
            </label>
            <input
              id="stok-dari"
              name="dari"
              type="date"
              defaultValue={dari}
              max={today}
              className={adminInputClass}
              aria-label="Dari tanggal"
            />
          </div>
          <div>
            <label htmlFor="stok-sampai" className="sr-only">
              Sampai tanggal
            </label>
            <input
              id="stok-sampai"
              name="sampai"
              type="date"
              defaultValue={sampai}
              max={today}
              className={adminInputClass}
              aria-label="Sampai tanggal"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className={adminBtnPrimary}>
              Terapkan
            </button>
            {type !== "ALL" || category || itemId || dari || sampai ? (
              <Link
                href="/admin/stok"
                className="inline-flex h-10 items-center justify-center rounded-[10px] px-3 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
              >
                Reset
              </Link>
            ) : null}
          </div>
        </form>
      </div>

      {data.total === 0 ? (
        <div className="px-5 py-14 text-center">
          <p className="text-sm font-semibold text-neutral-800">
            Belum ada transaksi stok
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            Ubah filter tanggal/jenis atau catat transaksi baru.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className={adminTableClass}>
              <caption className="sr-only">
                Riwayat barang masuk dan keluar beserta perubahan stok
              </caption>
              <thead>
                <tr>
                  <th scope="col" className={adminThClass}>Tanggal</th>
                  <th scope="col" className={adminThClass}>Jenis</th>
                  <th scope="col" className={adminThClass}>Barang</th>
                  <th scope="col" className={adminThClass}>Jumlah</th>
                  <th scope="col" className={adminThClass}>Stok</th>
                  <th scope="col" className={adminThClass}>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-blue-50/30">
                    <td className={`${adminTdClass} whitespace-nowrap text-neutral-600`}>
                      {formatDateId(row.date)}
                    </td>
                    <td className={adminTdClass}>
                      <MovementTypeBadge type={row.type} />
                    </td>
                    <td className={adminTdClass}>
                      <span className="font-mono text-[11px] text-neutral-500">
                        {row.item.code}
                      </span>
                      <p className="text-sm font-semibold text-neutral-900">
                        {row.item.name}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {row.item.category.name}
                      </p>
                    </td>
                    <td
                      className={`${adminTdClass} whitespace-nowrap font-semibold tabular-nums ${
                        row.type === "IN"
                          ? "text-green-700"
                          : row.type === "OUT"
                            ? "text-blue-700"
                            : "text-amber-700"
                      }`}
                    >
                      {row.type === "IN" ||
                      (row.type === "ADJUSTMENT" && row.stockAfter >= row.stockBefore)
                        ? "+"
                        : "-"}
                      {formatNumber(row.quantity)}{" "}
                      <span className="text-xs font-normal text-neutral-500">
                        {row.item.unit}
                      </span>
                    </td>
                    <td className={`${adminTdClass} whitespace-nowrap text-xs text-neutral-600 tabular-nums`}>
                      {formatNumber(row.stockBefore)} &rarr;{" "}
                      <span className="font-semibold text-neutral-800">
                        {formatNumber(row.stockAfter)}
                      </span>
                    </td>
                    <td className={`${adminTdClass} max-w-[260px] text-xs leading-relaxed text-neutral-600`}>
                      <p>{row.note ?? "-"}</p>
                      {row.type === "ADJUSTMENT" && row.reason && row.reason !== row.note ? (
                        <p className="mt-1 text-amber-700">Alasan: {row.reason}</p>
                      ) : null}
                      {row.reference ? (
                        <p className="mt-1">
                          <span className="rounded-md bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue-700">
                            {row.reference}
                          </span>
                        </p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <AdminPagination
            basePath="/admin/stok"
            params={{
              type: type === "ALL" ? undefined : type,
              kategori: category || undefined,
              item: itemId || undefined,
              dari: dari || undefined,
              sampai: sampai || undefined,
            }}
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            label="transaksi"
          />
        </>
      )}
    </section>
  );
}

function PageSkeleton() {
  return (
    <div aria-hidden="true" className="h-[30rem] animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70" />
  );
}
