import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  IconArrowLeft,
  IconClockHour4,
  IconFileCheck,
  IconUser,
} from "@tabler/icons-react";
import {
  PermintaanDecisionPanel,
  type PermintaanPanelItem,
} from "@/components/admin/permintaan-decision-panel";
import { PermintaanCancelButton } from "@/components/admin/permintaan-cancel-button";
import { AccessCodeCopy } from "@/components/admin/access-code-copy";
import { PermintaanStatusBadge } from "@/components/admin/status-badge";
import { adminCardClass } from "@/components/admin/styles";
import { getKodeAkses } from "@/lib/permintaan/access";
import { getPermintaanDetail } from "@/lib/admin/queries/permintaan";
import { requireAdminSession } from "@/lib/auth/require-admin";
import { canWrite } from "@/lib/auth/roles";
import {
  formatDateId,
  formatDateTimeId,
  formatNumber,
} from "@/lib/admin/shared";

export const metadata: Metadata = {
  title: "Detail Permintaan",
};

type DetailPageProps = {
  params: Promise<{ id: string }>;
};

export default function PermintaanDetailPage({ params }: DetailPageProps) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <DetailContent params={params} />
    </Suspense>
  );
}

async function DetailContent({ params }: DetailPageProps) {
  const { id } = await params;
  const session = await requireAdminSession();
  const canDecide = canWrite(session.roleLevel);
  const detail = await getPermintaanDetail(id);

  if (!detail) {
    notFound();
  }

  const kodeAkses = getKodeAkses(detail.nomor);

  const totalDiminta = detail.items.reduce((sum, item) => sum + item.jumlah, 0);
  const totalDisetujui = detail.items.reduce(
    (sum, item) => sum + item.jumlahDisetujui,
    0,
  );
  const pendingCount = detail.items.filter((item) => item.status === "PENDING").length;
  const approvedCount = detail.items.filter((item) => item.status === "APPROVED").length;

  const panelItems: PermintaanPanelItem[] = detail.items.map((item) => ({
    id: item.id,
    code: item.item.code,
    name: item.item.name,
    unit: item.item.unit,
    categoryName: item.item.category.name,
    jumlah: item.jumlah,
    jumlahDisetujui: item.jumlahDisetujui,
    status: item.status,
    catatan: item.catatan,
    stock: item.item.stock,
    active: item.item.active,
  }));

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/admin/permintaan"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-content-secondary transition-colors hover:text-blue-700"
        >
          <IconArrowLeft size={16} stroke={1.25} aria-hidden="true" />
          Kembali ke daftar permintaan
        </Link>
      </div>

      <section className={`${adminCardClass} overflow-hidden`}>
        <div className="border-b border-stroke-primary px-4 py-5 sm:px-5 lg:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  aria-hidden="true"
                  className="grid size-9 place-items-center rounded-xl bg-blue-50 text-blue-600"
                >
                  <IconFileCheck size={20} stroke={1.5} />
                </span>
                <p className="tabular-nums text-sm font-bold text-content-primary">
                  {detail.nomor}
                </p>
                <PermintaanStatusBadge status={detail.status} />
              </div>
              <h2 className="mt-3 text-xl font-bold text-content-primary">
                Permintaan Barang
              </h2>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-content-secondary sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <IconUser size={16} stroke={1.25} aria-hidden="true" />
                  {detail.namaPegawai}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <IconClockHour4 size={16} stroke={1.25} aria-hidden="true" />
                  Diajukan {formatDateId(detail.tanggal)} &middot;{" "}
                  {formatDateTimeId(detail.createdAt)} WIB
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                <span className="text-content-secondary">Kode akses</span>
                {kodeAkses ? (
                  <>
                    <span className="rounded-md border border-stroke-primary bg-background-secondary px-2 py-0.5 text-xs font-bold uppercase text-content-primary tabular-nums">
                      {kodeAkses}
                    </span>
                    <AccessCodeCopy kode={kodeAkses} />
                  </>
                ) : (
                  <span className="text-content-secondary">Tidak tersedia</span>
                )}
              </div>
            </div>

            <dl className="grid shrink-0 grid-cols-2 gap-3 sm:w-72">
              <div className="rounded-xl bg-background-secondary px-3.5 py-2.5">
                <dt className="text-xs font-medium text-content-secondary">Barang</dt>
                <dd className="mt-0.5 text-lg font-bold text-content-primary tabular-nums">
                  {formatNumber(detail.items.length)}
                </dd>
              </div>
              <div className="rounded-xl bg-background-secondary px-3.5 py-2.5">
                <dt className="text-xs font-medium text-content-secondary">Total diminta</dt>
                <dd className="mt-0.5 text-lg font-bold text-content-primary tabular-nums">
                  {formatNumber(totalDiminta)}
                </dd>
              </div>
              <div className="rounded-xl bg-green-50 px-3.5 py-2.5">
                <dt className="text-xs font-medium text-green-700">Disetujui</dt>
                <dd className="mt-0.5 text-lg font-bold text-green-800 tabular-nums">
                  {formatNumber(approvedCount)}
                </dd>
              </div>
              <div className="rounded-xl bg-yellow-50 px-3.5 py-2.5">
                <dt className="text-xs font-medium text-yellow-700">Menunggu</dt>
                <dd className="mt-0.5 text-lg font-bold text-yellow-800 tabular-nums">
                  {formatNumber(pendingCount)}
                </dd>
              </div>
            </dl>
          </div>

          {detail.catatan ? (
            <div className="mt-4 rounded-xl border border-stroke-primary bg-background-secondary px-3.5 py-3 text-sm text-content-secondary">
              <p className="text-xs font-semibold text-content-secondary">
                Catatan keputusan
              </p>
              <p className="mt-1 leading-relaxed">{detail.catatan}</p>
            </div>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-content-secondary">
              <span>Total disetujui: {formatNumber(totalDisetujui)} unit</span>
              {detail.diputuskanAt ? (
                <span>
                  Diputuskan {formatDateTimeId(detail.diputuskanAt)} WIB
                  {detail.diputuskanOleh
                    ? ` oleh ${detail.diputuskanOleh}`
                    : ""}
                </span>
              ) : (
                <span>Belum seluruh barang diputuskan</span>
              )}
            </div>
            {canDecide && detail.status === "PENDING" ? (
              <PermintaanCancelButton
                permintaanId={detail.id}
                nomor={detail.nomor}
              />
            ) : null}
          </div>
        </div>
      </section>

      <PermintaanDecisionPanel
        permintaanId={detail.id}
        items={panelItems}
        readOnly={!canDecide}
      />
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-5">
      <div className="h-5 w-56 animate-pulse rounded bg-background-tertiary" />
      <div className="h-48 animate-pulse rounded-xl border border-stroke-primary bg-surface/70" />
      <div className="h-72 animate-pulse rounded-xl border border-stroke-primary bg-surface/70" />
    </div>
  );
}
