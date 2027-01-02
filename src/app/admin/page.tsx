import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  IconAlertTriangle,
  IconArrowDownLeft,
  IconArrowUpRight,
  IconFileCheck,
  IconPackage,
  IconReportAnalytics,
  IconUsers,
} from "@tabler/icons-react";
import { getAdminDashboardData } from "@/lib/admin/queries/dashboard";
import {
  formatDateId,
  formatNumber,
} from "@/lib/admin/shared";
import { MovementTypeBadge, PermintaanStatusBadge } from "@/components/admin/status-badge";
import { adminBtnPrimary, adminBtnSecondary, adminCardClass } from "@/components/admin/styles";

export const metadata: Metadata = {
  title: "Ringkasan Admin",
};

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const data = await getAdminDashboardData();

  const cards = [
    {
      label: "Permintaan menunggu",
      value: data.pendingCount,
      detail: `${data.partialCount} permintaan diproses sebagian`,
      icon: IconFileCheck,
      iconClass: "bg-yellow-50 text-yellow-600",
    },
    {
      label: "Stok menipis / habis",
      value: data.inventory.low + data.inventory.out,
      detail: `${data.inventory.low} menipis, ${data.inventory.out} habis`,
      icon: IconAlertTriangle,
      iconClass: "bg-red-50 text-red-600",
    },
    {
      label: "Barang aktif",
      value: data.inventory.total,
      detail: `${data.inventory.available} tersedia, ${data.activeCategoryCount} kategori aktif`,
      icon: IconPackage,
      iconClass: "bg-blue-50 text-blue-600",
    },
    {
      label: "Pegawai aktif",
      value: data.activeEmployeeCount,
      detail: `${data.employeeCount} pegawai terdaftar`,
      icon: IconUsers,
      iconClass: "bg-green-50 text-green-600",
    },
  ];

  return (
    <div className="space-y-5">
      {data.lowStockTotal > 0 ? (
        <section
          role="status"
          aria-label="Peringatan stok menipis dan habis"
          className="rounded-xl border border-yellow-200 bg-yellow-50/90 px-4 py-4 sm:px-5"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-2.5">
              <IconAlertTriangle
                size={20}
                stroke={1.5}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-yellow-600"
              />
              <div>
                <h2 className="text-sm font-bold text-yellow-900">
                  Peringatan Stok: {formatNumber(data.lowStockTotal)} barang menipis atau habis
                </h2>
              </div>
            </div>
            <Link
              href="/admin/stok"
              className="shrink-0 text-xs font-semibold text-yellow-900 underline underline-offset-2 hover:text-yellow-900"
            >
              Kelola stok
            </Link>
          </div>

          <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {data.lowStockItems.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/admin/stok?item=${item.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-yellow-200/70 bg-surface/80 px-3 py-2 text-xs transition-colors hover:border-yellow-300 hover:bg-surface"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-content-primary">
                      {item.name}
                    </span>
                    <span className="block truncate text-content-secondary">
                      {item.code} &middot; {item.category}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                      item.stock <= 0
                        ? "bg-red-100 text-red-700"
                        : "bg-yellow-100 text-yellow-800"
                    }`}
                  >
                    {formatNumber(item.stock)} / min {formatNumber(item.minimumStock)} {item.unit}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {data.lowStockTotal > data.lowStockItems.length ? (
            <p className="mt-2 text-xs text-yellow-800">
              dan {formatNumber(data.lowStockTotal - data.lowStockItems.length)} barang lainnya.
            </p>
          ) : null}
        </section>
      ) : null}

      <div className="flex flex-wrap gap-2.5">
        <Link href="/admin/permintaan" className={adminBtnPrimary}>
          <IconFileCheck size={16} stroke={1.25} aria-hidden="true" />
          Proses permintaan
        </Link>
        <Link href="/admin/stok" className={adminBtnSecondary}>
          <IconPackage size={16} stroke={1.25} aria-hidden="true" />
          Catat stok
        </Link>
        <Link href="/admin/laporan" className={adminBtnSecondary}>
          <IconReportAnalytics size={16} stroke={1.25} aria-hidden="true" />
          Buat laporan
        </Link>
      </div>

      <section aria-label="Ringkasan data" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const IconComponent = card.icon;

          return (
            <article key={card.label} className={`${adminCardClass} p-4 sm:p-5`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-content-secondary">{card.label}</p>
                  <p className="mt-2 text-2xl font-bold text-content-primary tabular-nums">
                    {formatNumber(card.value)}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={`grid size-10 shrink-0 place-items-center rounded-xl ${card.iconClass}`}
                >
                  <IconComponent size={20} stroke={1.5} />
                </span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-content-secondary">
                {card.detail}
              </p>
            </article>
          );
        })}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`${adminCardClass} overflow-hidden`}>
          <div className="flex items-center justify-between gap-3 border-b border-stroke-primary px-4 py-4 sm:px-5">
            <div>
              <h2 className="text-base font-bold text-content-primary">
                Permintaan Perlu Diproses
              </h2>
            </div>
            <Link
              href="/admin/permintaan"
              className="shrink-0 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Lihat semua
            </Link>
          </div>

          {data.pendingList.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-content-secondary">
              Tidak ada permintaan yang perlu diproses.
            </p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {data.pendingList.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/admin/permintaan/${item.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-background-secondary sm:px-5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-content-primary">
                        {item.nomor}
                      </p>
                      <p className="mt-1 truncate text-xs text-content-secondary">
                        {item.namaPegawai} &middot; {formatDateId(item.tanggal)} &middot;{" "}
                        {item.itemCount} barang ({formatNumber(item.totalJumlah)} unit)
                      </p>
                    </div>
                    <PermintaanStatusBadge status={item.status} className="shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${adminCardClass} overflow-hidden`}>
          <div className="flex items-center justify-between gap-3 border-b border-stroke-primary px-4 py-4 sm:px-5">
            <div>
              <h2 className="text-base font-bold text-content-primary">
                Pergerakan Stok Terbaru
              </h2>
            </div>
            <Link
              href="/admin/stok"
              className="shrink-0 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Riwayat
            </Link>
          </div>

          {data.recentMovements.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-content-secondary">
              Belum ada pergerakan stok.
            </p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {data.recentMovements.map((movement) => (
                <li key={movement.id} className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-content-primary">
                      {movement.item.name}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-content-secondary">
                      <span>{formatDateId(movement.date)}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span className="tabular-nums">{movement.item.code}</span>
                      {movement.reference ? (
                        <>
                          <span aria-hidden="true">&middot;</span>
                          <span>{movement.reference}</span>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <MovementTypeBadge type={movement.type} />
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-content-secondary tabular-nums">
                      {movement.type === "IN" ? (
                        <IconArrowDownLeft size={14} stroke={1.25} aria-hidden="true" className="text-green-600" />
                      ) : (
                        <IconArrowUpRight size={14} stroke={1.25} aria-hidden="true" className="text-blue-600" />
                      )}
                      {formatNumber(movement.quantity)} {movement.item.unit}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-5">
      <div className="flex gap-2.5">
        <div className="h-10 w-40 animate-pulse rounded-lg bg-background-tertiary/80" />
        <div className="h-10 w-28 animate-pulse rounded-lg bg-background-tertiary" />
        <div className="h-10 w-32 animate-pulse rounded-lg bg-background-tertiary" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-xl border border-stroke-primary bg-surface/70"
          />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-xl border border-stroke-primary bg-surface/70" />
        <div className="h-72 animate-pulse rounded-xl border border-stroke-primary bg-surface/70" />
      </div>
    </div>
  );
}
