import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import {
  IconFileSpreadsheet,
  IconReportAnalytics,
} from "@tabler/icons-react";
import { PrintButton } from "@/components/admin/print-button";
import { StockStatusBadge } from "@/components/dashboard/stock-status-badge";
import { PermintaanStatusBadge } from "@/components/admin/status-badge";
import {
  adminBtnPrimary,
  adminBtnSecondary,
  adminCardClass,
  adminInputClass,
  adminTdClass,
  adminThClass,
} from "@/components/admin/styles";
import { getAdminCategories } from "@/lib/admin/queries/inventory";
import { getAppSetting } from "@/lib/admin/queries/settings";
import {
  getReportData,
  type MovementReport,
  type PermintaanReport,
  type StockReport,
} from "@/lib/admin/queries/reports";
import {
  buildReportExportHref,
  buildReportHref,
  parseReportQuery,
} from "@/lib/admin/report-params";
import {
  formatDateId,
  formatNumber,
  REPORT_TYPE_LABEL,
  REPORT_TYPES,
} from "@/lib/admin/shared";
import type { RawSearchParams } from "@/lib/inventory/params";
import { todayIso } from "@/lib/permintaan/date";

export const metadata: Metadata = {
  title: "Laporan",
};

type LaporanPageProps = {
  searchParams: Promise<RawSearchParams>;
};

export default function AdminLaporanPage({ searchParams }: LaporanPageProps) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LaporanContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LaporanContent({ searchParams }: LaporanPageProps) {
  await io();
  const raw = await searchParams;
  const query = parseReportQuery(raw);
  const [report, categories, setting] = await Promise.all([
    getReportData(query),
    getAdminCategories(),
    getAppSetting(),
  ]);
  const today = todayIso();
  const exportHref = buildReportExportHref(report.query);

  return (
    <section className={`${adminCardClass} overflow-hidden print-area`}>
      <div className="border-b border-neutral-200/80 px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid print:hidden"
          >
            <IconReportAnalytics size={20} stroke={1.9} />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900">
              Laporan Persediaan
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-neutral-500 sm:text-sm print:hidden">
              Pilih jenis laporan dan rentang tanggal, lalu cetak/simpan PDF
              atau unduh sebagai Excel.
            </p>
          </div>
        </div>
      </div>

      <div className="no-print border-b border-neutral-200/80 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap gap-1.5">
          {REPORT_TYPES.map((type) => {
            const active = query.type === type;
            return (
              <Link
                key={type}
                href={buildReportHref(query, { type })}
                aria-current={active ? "page" : undefined}
                className={`inline-flex h-9 items-center rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-blue-500 text-white"
                    : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900"
                }`}
              >
                {REPORT_TYPE_LABEL[type].replace("Laporan ", "")}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="no-print border-b border-neutral-200/80 px-4 py-3.5 sm:px-5">
        <form
          method="get"
          action="/admin/laporan"
          className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[150px_1fr_1fr_200px_auto]"
        >
          <input type="hidden" name="jenis" value={query.type} />
          <div>
            <label
              htmlFor="laporan-dari"
              className="mb-1 block text-[11px] font-semibold text-neutral-500"
            >
              Dari tanggal
            </label>
            <input
              id="laporan-dari"
              name="dari"
              type="date"
              defaultValue={query.dari}
              max={today}
              className={adminInputClass}
            />
          </div>
          <div>
            <label
              htmlFor="laporan-sampai"
              className="mb-1 block text-[11px] font-semibold text-neutral-500"
            >
              Sampai tanggal
            </label>
            <input
              id="laporan-sampai"
              name="sampai"
              type="date"
              defaultValue={query.sampai}
              max={today}
              className={adminInputClass}
            />
          </div>
          <div>
            <label
              htmlFor="laporan-kategori"
              className="mb-1 block text-[11px] font-semibold text-neutral-500"
            >
              Kategori
            </label>
            <select
              id="laporan-kategori"
              name="kategori"
              defaultValue={query.category ?? ""}
              className={adminInputClass}
            >
              <option value="">Semua kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className={adminBtnPrimary}>
              Tampilkan
            </button>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a href={exportHref} className={adminBtnSecondary} download>
            <IconFileSpreadsheet size={17} stroke={2} aria-hidden="true" className="text-green-600" />
            Unduh Excel
          </a>
          <PrintButton />
          {query.type === "stok" ? (
            <p className="text-xs text-neutral-500">
              Laporan stok menampilkan kondisi saat ini; rentang tanggal tidak
              memengaruhi data stok.
            </p>
          ) : null}
        </div>
      </div>

      <div className="px-4 py-5 sm:px-5 lg:px-6">
        <div className="mb-4 flex flex-col gap-1 border-b border-neutral-200 pb-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-blue-700">
              LACI KESRA &middot; {setting.instansi}
            </p>
            {setting.alamat || setting.telepon || setting.email ? (
              <p className="mt-0.5 text-[11px] leading-relaxed text-neutral-500">
                {[setting.alamat, setting.telepon, setting.email]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
            <h3 className="mt-1 text-lg font-bold tracking-[-0.02em] text-neutral-900">
              {report.title}
            </h3>
          </div>
          <div className="text-xs leading-relaxed text-neutral-500 sm:text-right">
            {query.type === "stok" ? (
              <p>Per {formatDateId(today)}</p>
            ) : (
              <p>
                Periode {formatDateId(report.query.dari)} &ndash;{" "}
                {formatDateId(report.query.sampai)}
              </p>
            )}
            {report.categoryName ? <p>Kategori: {report.categoryName}</p> : null}
          </div>
        </div>

        <ReportSummary report={report.data} />
        <ReportTable report={report.data} />

        {setting.penandatangan ? (
          <div className="mt-8 flex justify-end print:mt-10">
            <div className="min-w-[220px] text-center text-xs leading-relaxed text-neutral-700">
              <p>{setting.jabatan || "Penanggung Jawab"}</p>
              <div className="h-16" aria-hidden="true" />
              <p className="font-semibold text-neutral-900 underline underline-offset-4">
                {setting.penandatangan}
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ReportSummary({
  report,
}: {
  report: StockReport | MovementReport | PermintaanReport;
}) {
  let cards: Array<{ label: string; value: string | number }> = [];

  if (report.type === "stok") {
    cards = [
      { label: "Total barang", value: report.summary.totalItems },
      { label: "Tersedia", value: report.summary.available },
      { label: "Menipis", value: report.summary.low },
      { label: "Habis", value: report.summary.out },
      { label: "Total stok", value: report.summary.totalStock },
    ];
  } else if (report.type === "permintaan") {
    cards = [
      { label: "Total permintaan", value: report.summary.total },
      { label: "Menunggu", value: report.summary.pending },
      { label: "Diproses sebagian", value: report.summary.partial },
      { label: "Disetujui", value: report.summary.approved },
      { label: "Ditolak", value: report.summary.rejected },
      { label: "Dibatalkan", value: report.summary.cancelled },
    ];
  } else {
    cards = [
      { label: "Total transaksi", value: report.summary.totalTransactions },
      { label: "Total jumlah", value: report.summary.totalQuantity },
      { label: "Jenis barang", value: report.summary.itemCount },
    ];
  }

  return (
    <div
      className={`mb-5 grid gap-2.5 sm:grid-cols-3 ${
        report.type === "permintaan" ? "lg:grid-cols-6" : "lg:grid-cols-5"
      }`}
    >
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-xl border border-neutral-200/80 bg-neutral-50/70 px-3.5 py-3 print:bg-white"
        >
          <p className="text-[11px] font-medium text-neutral-500">{card.label}</p>
          <p className="mt-1 text-xl font-bold tracking-[-0.02em] text-neutral-900 tabular-nums">
            {typeof card.value === "number"
              ? formatNumber(card.value)
              : card.value}
          </p>
        </div>
      ))}
    </div>
  );
}

function ReportTable({
  report,
}: {
  report: StockReport | MovementReport | PermintaanReport;
}) {
  if (report.rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-300 px-5 py-12 text-center">
        <p className="text-sm font-semibold text-neutral-800">
          Tidak ada data pada laporan ini
        </p>
        <p className="mt-1 text-xs text-neutral-500">
          Ubah jenis laporan, kategori, atau rentang tanggal.
        </p>
      </div>
    );
  }

  if (report.type === "stok") {
    return (
      <div className="overflow-x-auto rounded-xl border border-neutral-200/80">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm print:min-w-0 print:text-[11px]">
          <caption className="sr-only">Rincian laporan stok barang</caption>
          <thead>
            <tr>
              <th className={adminThClass}>Kode</th>
              <th className={adminThClass}>Nama Barang</th>
              <th className={adminThClass}>Kategori</th>
              <th className={adminThClass}>Stok</th>
              <th className={adminThClass}>Minimum</th>
              <th className={adminThClass}>Status</th>
            </tr>
          </thead>
          <tbody>
            {report.rows.map((row) => (
              <tr key={row.id}>
                <td className={`${adminTdClass} whitespace-nowrap font-mono text-xs text-neutral-600`}>
                  {row.code}
                </td>
                <td className={`${adminTdClass} font-medium text-neutral-900`}>
                  {row.name}
                  {!row.active ? (
                    <span className="ml-1.5 text-[11px] font-normal text-neutral-400">
                      (nonaktif)
                    </span>
                  ) : null}
                </td>
                <td className={`${adminTdClass} text-neutral-600`}>{row.category}</td>
                <td className={`${adminTdClass} whitespace-nowrap font-semibold tabular-nums text-neutral-900`}>
                  {formatNumber(row.stock)} {row.unit}
                </td>
                <td className={`${adminTdClass} whitespace-nowrap tabular-nums text-neutral-600`}>
                  {formatNumber(row.minimumStock)} {row.unit}
                </td>
                <td className={adminTdClass}>
                  <StockStatusBadge status={row.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (report.type === "permintaan") {
    return (
      <div className="overflow-x-auto rounded-xl border border-neutral-200/80">
        <table className="w-full min-w-[1000px] border-collapse text-left text-sm print:min-w-0 print:text-[11px]">
          <caption className="sr-only">Rincian laporan permintaan barang</caption>
          <thead>
            <tr>
              <th className={adminThClass}>Nomor</th>
              <th className={adminThClass}>Tanggal</th>
              <th className={adminThClass}>Pegawai</th>
              <th className={adminThClass}>Barang</th>
              <th className={adminThClass}>Diminta</th>
              <th className={adminThClass}>Disetujui</th>
              <th className={adminThClass}>Status</th>
              <th className={adminThClass}>Catatan</th>
            </tr>
          </thead>
          <tbody>
            {report.rows.map((row) => (
              <tr key={row.id}>
                <td className={`${adminTdClass} whitespace-nowrap font-mono text-xs text-neutral-700`}>
                  {row.nomor}
                </td>
                <td className={`${adminTdClass} whitespace-nowrap text-neutral-600`}>
                  {formatDateId(row.tanggal)}
                </td>
                <td className={`${adminTdClass} font-medium text-neutral-800`}>
                  {row.namaPegawai}
                </td>
                <td className={`${adminTdClass} align-top`}>
                  <p className="whitespace-nowrap text-xs text-neutral-600">
                    {formatNumber(row.itemCount)} barang
                  </p>
                  {row.items.length > 0 ? (
                    <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-neutral-500">
                      {row.items.map((item) => (
                        <li key={item.itemId}>
                          <span className="font-medium text-neutral-800">
                            {item.name}
                          </span>
                          : {formatNumber(item.jumlah)} {item.unit}
                          {item.status === "APPROVED"
                            ? ` (disetujui ${formatNumber(item.jumlahDisetujui)})`
                            : item.status === "REJECTED"
                              ? " (ditolak)"
                              : item.status === "UNFULFILLED"
                                ? " (tidak terpenuhi)"
                                : ""}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </td>
                <td className={`${adminTdClass} tabular-nums text-neutral-700`}>
                  {formatNumber(row.totalDiminta)}
                </td>
                <td className={`${adminTdClass} tabular-nums text-neutral-700`}>
                  {formatNumber(row.totalDisetujui)}
                </td>
                <td className={adminTdClass}>
                  <PermintaanStatusBadge status={row.status} />
                </td>
                <td className={`${adminTdClass} max-w-[220px] text-xs leading-relaxed text-neutral-500`}>
                  {row.catatan ?? "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-neutral-200/80">
      <table className="w-full min-w-[820px] border-collapse text-left text-sm print:min-w-0 print:text-[11px]">
        <caption className="sr-only">
          Rincian laporan barang {report.type === "masuk" ? "masuk" : "keluar"}
        </caption>
        <thead>
          <tr>
            <th className={adminThClass}>Tanggal</th>
            <th className={adminThClass}>Barang</th>
            <th className={adminThClass}>Kategori</th>
            <th className={adminThClass}>Jumlah</th>
            <th className={adminThClass}>Stok Sebelum</th>
            <th className={adminThClass}>Stok Sesudah</th>
            <th className={adminThClass}>Keterangan</th>
          </tr>
        </thead>
        <tbody>
          {report.rows.map((row) => (
            <tr key={row.id}>
              <td className={`${adminTdClass} whitespace-nowrap text-neutral-600`}>
                {formatDateId(row.date)}
              </td>
              <td className={adminTdClass}>
                <span className="font-mono text-[11px] text-neutral-500">{row.code}</span>
                <p className="font-medium text-neutral-900">{row.name}</p>
              </td>
              <td className={`${adminTdClass} text-neutral-600`}>{row.category}</td>
              <td className={`${adminTdClass} whitespace-nowrap font-semibold tabular-nums text-neutral-800`}>
                {formatNumber(row.quantity)} {row.unit}
              </td>
              <td className={`${adminTdClass} tabular-nums text-neutral-600`}>
                {formatNumber(row.stockBefore)}
              </td>
              <td className={`${adminTdClass} tabular-nums text-neutral-600`}>
                {formatNumber(row.stockAfter)}
              </td>
              <td className={`${adminTdClass} max-w-[240px] text-xs leading-relaxed text-neutral-600`}>
                <p>{row.note ?? "-"}</p>
                {row.reference ? (
                  <p className="mt-1 font-mono text-[10px] font-semibold text-blue-700">
                    {row.reference}
                  </p>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div aria-hidden="true" className="h-[34rem] animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70" />
  );
}
