import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  IconAlertTriangle,
  IconArrowDownLeft,
  IconArrowUpRight,
  IconCategory,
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
      iconClass: "bg-amber-50 text-amber-600",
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
          className="rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-4 sm:px-5"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-2.5">
              <IconAlertTriangle
                size={20}
                stroke={2}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-amber-600"
              />
              <div>
                <h2 className="text-sm font-bold text-amber-900">
                  Peringatan Stok: {formatNumber(data.lowStockTotal)} barang menipis atau habis
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-amber-800">
                  Segera lakukan pengadaan atau penyesuaian stok untuk barang berikut.
                </p>
              </div>
            </div>
            <Link
              href="/admin/stok"
              className="shrink-0 text-xs font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-950"
            >
              Kelola Stok
            </Link>
          </div>

          <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {data.lowStockItems.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/admin/stok?item=${item.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/70 bg-white/80 px-3 py-2 text-xs transition-colors hover:border-amber-300 hover:bg-white"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-neutral-900">
                      {item.name}
                    </span>
                    <span className="block truncate text-neutral-500">
                      {item.code} &middot; {item.category}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                      item.stock <= 0
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {formatNumber(item.stock)} / min {formatNumber(item.minimumStock)} {item.unit}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {data.lowStockTotal > data.lowStockItems.length ? (
            <p className="mt-2 text-xs text-amber-800">
              dan {formatNumber(data.lowStockTotal - data.lowStockItems.length)} barang lainnya.
            </p>
          ) : null}
        </section>
      ) : null}

      <div className="flex flex-wrap gap-2.5">
        <Link href="/admin/permintaan" className={adminBtnPrimary}>
          <IconFileCheck size={17} stroke={2} aria-hidden="true" />
          Proses Permintaan
        </Link>
        <Link href="/admin/stok" className={adminBtnSecondary}>
          <IconPackage size={17} stroke={2} aria-hidden="true" />
          Catat Stok
        </Link>
        <Link href="/admin/laporan" className={adminBtnSecondary}>
          <IconReportAnalytics size={17} stroke={2} aria-hidden="true" />
          Buat Laporan
        </Link>
      </div>

      <section aria-label="Ringkasan data" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const IconComponent = card.icon;

          return (
            <article key={card.label} className={`${adminCardClass} p-4 sm:p-5`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-neutral-500">{card.label}</p>
                  <p className="mt-2 text-2xl font-bold tracking-[-0.03em] text-neutral-900 tabular-nums">
                    {formatNumber(card.value)}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={`grid size-10 shrink-0 place-items-center rounded-xl ${card.iconClass}`}
                >
                  <IconComponent size={20} stroke={1.9} />
                </span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-neutral-500">
                {card.detail}
              </p>
            </article>
          );
        })}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`${adminCardClass} overflow-hidden`}>
          <div className="flex items-center justify-between gap-3 border-b border-neutral-200/80 px-4 py-4 sm:px-5">
            <div>
              <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900">
                Permintaan Perlu Diproses
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500">
                Permintaan menunggu dan diproses sebagian.
              </p>
            </div>
            <Link
              href="/admin/permintaan"
              className="shrink-0 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Lihat semua
            </Link>
          </div>

          {data.pendingList.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-neutral-500">
              Tidak ada permintaan yang perlu diproses.
            </p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {data.pendingList.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/admin/permintaan/${item.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-blue-50/40 sm:px-5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-neutral-900">
                        {item.nomor}
                      </p>
                      <p className="mt-1 truncate text-xs text-neutral-500">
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
          <div className="flex items-center justify-between gap-3 border-b border-neutral-200/80 px-4 py-4 sm:px-5">
            <div>
              <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900">
                Pergerakan Stok Terbaru
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500">
                Catatan barang masuk dan keluar terakhir.
              </p>
            </div>
            <Link
              href="/admin/stok"
              className="shrink-0 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Riwayat
            </Link>
          </div>

          {data.recentMovements.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-neutral-500">
              Belum ada pergerakan stok.
            </p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {data.recentMovements.map((movement) => (
                <li key={movement.id} className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-neutral-900">
                      {movement.item.name}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500">
                      <span>{formatDateId(movement.date)}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span className="font-mono">{movement.item.code}</span>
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
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-700 tabular-nums">
                      {movement.type === "IN" ? (
                        <IconArrowDownLeft size={14} stroke={2.2} aria-hidden="true" className="text-green-600" />
                      ) : (
                        <IconArrowUpRight size={14} stroke={2.2} aria-hidden="true" className="text-blue-600" />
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

      <section className={`${adminCardClass} p-4 sm:p-5`}>
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
          >
            <IconCategory size={20} stroke={1.9} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-neutral-900">
              Alur kerja admin
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-neutral-500 sm:text-sm">
              Permintaan baru berstatus menunggu. Setujui seluruh atau sebagian
              barang; stok berkurang dan tercatat sebagai barang keluar saat
              persetujuan disimpan. Jika jumlah disetujui lebih kecil dari
              jumlah diminta, sisa kekurangannya tercatat pada barang tersebut
              dan permintaan berstatus diproses sebagian.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-5">
      <div className="flex gap-2.5">
        <div className="h-10 w-40 animate-pulse rounded-[10px] bg-neutral-200/80" />
        <div className="h-10 w-28 animate-pulse rounded-[10px] bg-neutral-200/70" />
        <div className="h-10 w-32 animate-pulse rounded-[10px] bg-neutral-200/70" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70"
          />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70" />
        <div className="h-72 animate-pulse rounded-2xl border border-neutral-200/70 bg-surface/70" />
      </div>
    </div>
  );
}
