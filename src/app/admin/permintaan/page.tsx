import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  IconEye,
  IconFileCheck,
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
        <div className="border-b border-neutral-200/80 px-4 py-4 sm:px-5">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
            >
              <IconFileCheck size={20} stroke={1.9} />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900">
                Daftar Permintaan
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-neutral-500 sm:text-sm">
                Tinjau permintaan pegawai, setujui seluruh atau sebagian
                barang, lalu stok tercatat otomatis.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-neutral-200/80 px-4 py-3 sm:px-5">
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
                    ? "bg-blue-500 text-white"
                    : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900"
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active ? "bg-white/20 text-white" : "bg-surface text-neutral-500"
                  }`}
                >
                  {formatNumber(data.counts[tab.key])}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="border-b border-neutral-200/80 px-4 py-3.5 sm:px-5">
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
                  size={17}
                  stroke={1.9}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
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
                className="inline-flex h-10 items-center justify-center rounded-[10px] px-3 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
              >
                Reset
              </Link>
            ) : null}
          </form>
        </div>

        {data.total === 0 ? (
          <div className="px-5 py-14 text-center">
            <p className="text-sm font-semibold text-neutral-800">
              Permintaan tidak ditemukan
            </p>
            <p className="mt-1 text-xs text-neutral-500">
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
                    <th scope="col" className={adminThClass}>Tanggal</th>
                    <th scope="col" className={adminThClass}>Pegawai</th>
                    <th scope="col" className={adminThClass}>Barang</th>
                    <th scope="col" className={adminThClass}>Status</th>
                    <th scope="col" className={`${adminThClass} text-right`}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-blue-50/30">
                      <td className={adminTdClass}>
                        <span className="font-mono text-xs font-semibold text-neutral-800">
                          {row.nomor}
                        </span>
                      </td>
                      <td className={`${adminTdClass} whitespace-nowrap text-neutral-600`}>
                        {formatDateId(row.tanggal)}
                      </td>
                      <td className={`${adminTdClass} font-medium text-neutral-800`}>
                        {row.namaPegawai}
                      </td>
                      <td className={adminTdClass}>
                        <p className="text-neutral-800">
                          {formatNumber(row.itemCount)} barang
                        </p>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {formatNumber(row.totalJumlah)} unit total
                        </p>
                      </td>
                      <td className={adminTdClass}>
                        <PermintaanStatusBadge status={row.status} />
                        {row.status === "PARTIAL" ? (
                          <p className="mt-1 text-[11px] text-neutral-500">
                            {row.pendingCount} menunggu, {row.approvedCount}{" "}
                            disetujui, {row.rejectedCount} ditolak
                          </p>
                        ) : null}
                      </td>
                      <td className={`${adminTdClass} text-right`}>
                        <Link
                          href={`/admin/permintaan/${row.id}`}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-blue-50 px-3 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
                        >
                          <IconEye size={15} stroke={2} aria-hidden="true" />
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
    <div aria-hidden="true" className="h-96 animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70" />
  );
}
