import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  IconEye,
  IconSearch,
} from "@tabler/icons-react";
import type { PermintaanStatus } from "@/generated/prisma/enums";
import { AdminPagination } from "@/components/admin/pagination";
import { PermintaanStatusBadge } from "@/components/admin/status-badge";
import {
  adminBtnPrimary,
  adminCardClass,
  adminInputClass,
  adminTableClass,
  adminTdClass,
  adminThClass,
} from "@/components/admin/styles";
import {
  getPermintaanListData,
  PERMINTAAN_FILTER_STATUSES,
} from "@/lib/admin/queries/permintaan";
import { getKodeAkses } from "@/lib/permintaan/access";
import {
  formatDateId,
  formatNumber,
  getStringParam,
  PERMINTAAN_STATUS_LABEL,
} from "@/lib/admin/shared";
import type { RawSearchParams } from "@/lib/inventory/params";

export const metadata: Metadata = {
  title: "Permintaan Admin",
};

const PER_PAGE = 10;

type AdminPermintaanPageProps = {
  searchParams: Promise<RawSearchParams>;
};

export default function AdminPermintaanPage({
  searchParams,
}: AdminPermintaanPageProps) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <PermintaanListContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PermintaanListContent({
  searchParams,
}: AdminPermintaanPageProps) {
  const raw = await searchParams;
  const rawStatus = getStringParam(raw.status).toUpperCase();
  const status: PermintaanStatus | "ALL" = (
    PERMINTAAN_FILTER_STATUSES as string[]
  ).includes(rawStatus)
    ? (rawStatus as PermintaanStatus)
    : "ALL";
  const q = getStringParam(raw.q).trim().slice(0, 80);
  const parsedPage = Number.parseInt(getStringParam(raw.page), 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const data = await getPermintaanListData({
    status,
    q,
    page,
    perPage: PER_PAGE,
  });

  const tabItems: Array<{ key: PermintaanStatus | "ALL"; label: string }> = [
    { key: "ALL", label: "Semua" },
    ...PERMINTAAN_FILTER_STATUSES.map((item) => ({
      key: item,
      label: PERMINTAAN_STATUS_LABEL[item],
    })),
  ];

  const baseParams = { status: status === "ALL" ? undefined : status, q: q || undefined };

  return (
    <div className="space-y-5">
      <section className={`${adminCardClass} overflow-hidden`}>
        <div className="flex flex-wrap gap-1.5 border-b border-stroke-primary px-4 py-3 sm:px-5">
          {tabItems.map((tab) => {
            const active = tab.key === status;
            const href =
              tab.key === "ALL"
                ? `/admin/permintaan${q ? `?q=${encodeURIComponent(q)}` : ""}`
                : `/admin/permintaan?status=${tab.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

            return (
              <Link
                key={tab.key}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-action text-action-fg"
                    : "bg-background-tertiary text-content-secondary hover:bg-background-tertiary hover:text-content-primary"
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs tabular-nums ${
                    active ? "bg-surface/20 text-white" : "bg-surface text-content-secondary"
                  }`}
                >
                  {formatNumber(data.counts[tab.key])}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="border-b border-stroke-primary px-4 py-3.5 sm:px-5">
          <form
            method="get"
            action="/admin/permintaan"
            className="flex flex-col gap-2.5 sm:flex-row sm:items-end"
          >
            {status !== "ALL" ? (
              <input type="hidden" name="status" value={status} />
            ) : null}
            <div className="min-w-0 flex-1">
              <label htmlFor="permintaan-search" className="sr-only">
                Cari nomor permintaan atau nama pegawai
              </label>
              <div className="relative">
                <IconSearch
                  size={16}
                  stroke={1.25}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-content-tertiary"
                />
                <input
                  id="permintaan-search"
                  name="q"
                  defaultValue={q}
                  placeholder="Cari nomor atau nama pegawai"
                  className={`${adminInputClass} pl-10`}
                  maxLength={80}
                />
              </div>
            </div>
            <button type="submit" className={adminBtnPrimary}>
              Cari
            </button>
            {q ? (
              <Link
                href={status === "ALL" ? "/admin/permintaan" : `/admin/permintaan?status=${status}`}
                className="inline-flex h-10 items-center justify-center rounded-lg px-3 text-sm font-semibold text-content-secondary hover:bg-background-tertiary hover:text-content-primary"
              >
                Reset
              </Link>
            ) : null}
          </form>
        </div>

        {data.total === 0 ? (
          <div className="px-5 py-14 text-center">
            <p className="text-sm font-semibold text-content-primary">
              Permintaan tidak ditemukan
            </p>
            <p className="mt-1 text-xs text-content-secondary">
              Ubah filter status atau kata kunci pencarian.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className={adminTableClass}>
                <caption className="sr-only">
                  Daftar permintaan barang pegawai beserta status dan aksinya
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className={adminThClass}>Nomor</th>
                    <th scope="col" className={adminThClass}>Kode akses</th>
                    <th scope="col" className={adminThClass}>Tanggal</th>
                    <th scope="col" className={adminThClass}>Pegawai</th>
                    <th scope="col" className={adminThClass}>Barang</th>
                    <th scope="col" className={adminThClass}>Status</th>
                    <th scope="col" className={`${adminThClass} text-right`}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-background-secondary">
                      <td className={adminTdClass}>
                        <span className="tabular-nums text-xs font-semibold text-content-primary">
                          {row.nomor}
                        </span>
                      </td>
                      <td className={adminTdClass}>
                        <span className="tabular-nums text-xs font-semibold uppercase text-content-primary">
                          {getKodeAkses(row.nomor) ?? "-"}
                        </span>
                      </td>
                      <td className={`${adminTdClass} whitespace-nowrap text-content-secondary`}>
                        {formatDateId(row.tanggal)}
                      </td>
                      <td className={`${adminTdClass} font-medium text-content-primary`}>
                        {row.namaPegawai}
                      </td>
                      <td className={adminTdClass}>
                        <p className="text-content-primary">
                          {formatNumber(row.itemCount)} barang
                        </p>
                        <p className="mt-0.5 text-xs text-content-secondary">
                          {formatNumber(row.totalJumlah)} unit total
                        </p>
                      </td>
                      <td className={adminTdClass}>
                        <PermintaanStatusBadge status={row.status} />
                        {row.status === "PARTIAL" ? (
                          <p className="mt-1 text-xs text-content-secondary">
                            {row.pendingCount} menunggu, {row.approvedCount}{" "}
                            disetujui, {row.rejectedCount} ditolak
                          </p>
                        ) : null}
                      </td>
                      <td className={`${adminTdClass} text-right`}>
                        <Link
                          href={`/admin/permintaan/${row.id}`}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-blue-50 px-3 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          <IconEye size={16} stroke={1.25} aria-hidden="true" />
                          Lihat
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <AdminPagination
              basePath="/admin/permintaan"
              params={{ status: baseParams.status, q: baseParams.q }}
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              label="permintaan"
            />
          </>
        )}
      </section>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div aria-hidden="true" className="h-96 animate-pulse rounded-xl border border-stroke-primary bg-surface/70" />
  );
}
