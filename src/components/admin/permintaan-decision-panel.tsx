"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useConfirmation } from "@idds/react";
import {
  IconCheck,
  IconX,
} from "@tabler/icons-react";
import type { PermintaanItemStatus } from "@/generated/prisma/enums";
import {
  approveAllPermintaanItems,
  approvePermintaanItem,
  rejectAllPermintaanItems,
  rejectPermintaanItem,
} from "@/lib/admin/permintaan-actions";
import { formatNumber } from "@/lib/admin/shared";
import { useActionToast } from "@/components/providers/use-action-toast";
import {
  adminBtnDanger,
  adminBtnPrimary,
  adminBtnSmall,
  adminCardClass,
  adminInputClass,
} from "@/components/admin/styles";
import { PermintaanItemStatusBadge } from "./status-badge";

export type PermintaanPanelItem = {
  id: string;
  code: string;
  name: string;
  unit: string;
  categoryName: string;
  jumlah: number;
  jumlahDisetujui: number;
  status: PermintaanItemStatus;
  catatan: string | null;
  stock: number;
  active: boolean;
};

type PermintaanDecisionPanelProps = {
  permintaanId: string;
  items: PermintaanPanelItem[];
  readOnly?: boolean;
};

export function PermintaanDecisionPanel({
  permintaanId,
  items,
  readOnly = false,
}: PermintaanDecisionPanelProps) {
  const router = useRouter();
  const notify = useActionToast();
  const { confirm } = useConfirmation();
  const [isPending, startTransition] = useTransition();
  const [catatan, setCatatan] = useState("");
  const [qtyById, setQtyById] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      items.map((item) => [
        item.id,
        item.status === "PENDING"
          ? String(Math.min(item.jumlah, item.stock))
          : String(item.jumlahDisetujui),
      ]),
    ),
  );

  const pendingItems = items.filter((item) => item.status === "PENDING");
  const pendingTotal = pendingItems.reduce((sum, item) => sum + item.jumlah, 0);
  const pendingCanAllBeApproved =
    pendingItems.length > 0 &&
    pendingItems.every((item) => item.stock >= item.jumlah);

  function runAction(action: () => Promise<{ ok: boolean; message?: string }>) {
    if (isPending) return;

    startTransition(async () => {
      try {
        const result = await action();

        if (result.ok) {
          notify.success(result.message ?? "Perubahan berhasil disimpan.");
          router.refresh();
          return;
        }

        notify.error(result.message ?? "Perubahan gagal disimpan.");
      } catch {
        notify.error("Terjadi kesalahan. Periksa koneksi lalu coba lagi.");
      }
    });
  }

  function handleApprove(item: PermintaanPanelItem) {
    const jumlah = Number.parseInt(qtyById[item.id] ?? "", 10);

    if (!Number.isFinite(jumlah) || jumlah < 1) {
      notify.error(
        `Jumlah yang disetujui untuk ${item.name} minimal 1.`,
        "Jumlah tidak valid",
      );
      return;
    }

    if (jumlah > item.jumlah) {
      notify.error(
        `Jumlah yang disetujui untuk ${item.name} maksimal ${item.jumlah} ${item.unit}.`,
        "Jumlah tidak valid",
      );
      return;
    }

    runAction(() =>
      approvePermintaanItem({
        permintaanId,
        permintaanItemId: item.id,
        jumlah,
        catatan,
      }),
    );
  }

  async function handleReject(item: PermintaanPanelItem) {
    if (isPending) return;

    const confirmed = await confirm({
      title: "Tolak Permintaan Barang?",
      message: `Tolak permintaan ${item.name} sebanyak ${formatNumber(item.jumlah)} ${item.unit}?`,
      confirmText: "Tolak",
      cancelText: "Batal",
      confirmClassName: "bg-red-600 text-white hover:bg-red-700",
    });

    if (!confirmed) return;

    runAction(() =>
      rejectPermintaanItem({
        permintaanId,
        permintaanItemId: item.id,
        catatan,
      }),
    );
  }

  function handleApproveAll() {
    if (
      !window.confirm(
        "Setujui semua barang yang masih menunggu sesuai jumlah diminta?",
      )
    ) {
      return;
    }

    runAction(() => approveAllPermintaanItems({ permintaanId, catatan }));
  }

  async function handleRejectAll() {
    if (isPending) return;

    const confirmed = await confirm({
      title: "Tolak Semua Permintaan?",
      message: `Tolak semua ${pendingItems.length} barang yang masih menunggu keputusan? Tindakan ini tidak dapat dibatalkan.`,
      confirmText: "Tolak Semua",
      cancelText: "Batal",
      confirmClassName: "bg-red-600 text-white hover:bg-red-700",
    });

    if (!confirmed) return;

    runAction(() => rejectAllPermintaanItems({ permintaanId, catatan }));
  }

  return (
    <section className={`${adminCardClass} overflow-hidden`}>
      <div className="border-b border-stroke-primary px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-content-primary">
              Keputusan Barang
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-content-secondary sm:text-sm">
              Setujui jumlah sebagian atau penuh per barang. Barang yang belum
              diputuskan tetap berstatus menunggu dan dapat diproses kemudian.
            </p>
          </div>

          {!readOnly && pendingItems.length > 0 ? (
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={handleApproveAll}
                disabled={isPending || !pendingCanAllBeApproved}
                title={
                  pendingCanAllBeApproved
                    ? undefined
                    : "Ada barang yang stoknya tidak mencukupi untuk disetujui penuh."
                }
                className={adminBtnPrimary}
              >
                <IconCheck size={17} stroke={2.2} aria-hidden="true" />
                Setujui Semua
              </button>
              <button
                type="button"
                onClick={handleRejectAll}
                disabled={isPending}
                className={adminBtnDanger}
              >
                <IconX size={17} stroke={2.2} aria-hidden="true" />
                Tolak Semua
              </button>
            </div>
          ) : null}
        </div>

        {!readOnly && pendingItems.length > 0 ? (
          <div className="mt-4">
            <label
              htmlFor="catatan-keputusan"
              className="mb-1.5 block text-xs font-semibold text-content-secondary"
            >
              Catatan keputusan / alasan penolakan (opsional)
            </label>
            <textarea
              id="catatan-keputusan"
              value={catatan}
              onChange={(event) => setCatatan(event.target.value)}
              rows={2}
              maxLength={500}
              disabled={isPending}
              placeholder="Mis. stok sedang digunakan untuk kegiatan lain"
              className={`${adminInputClass} h-auto min-h-[72px] py-2.5`}
            />
            {!pendingCanAllBeApproved ? (
              <p className="mt-1.5 text-xs font-medium text-amber-700">
                Sebagian barang memiliki stok kurang dari jumlah diminta.
                Setujui sebagian jumlah atau tolak barang tersebut.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left text-sm">
          <caption className="sr-only">
            Daftar barang dalam permintaan beserta keputusan admin
          </caption>
          <thead>
            <tr>
              <th className="border-b border-stroke-primary bg-background-secondary px-4 py-3 text-xs font-semibold text-content-secondary">
                Barang
              </th>
              <th className="w-36 border-b border-stroke-primary bg-background-secondary px-4 py-3 text-xs font-semibold text-content-secondary">
                Diminta
              </th>
              <th className="w-36 border-b border-stroke-primary bg-background-secondary px-4 py-3 text-xs font-semibold text-content-secondary">
                Stok Saat Ini
              </th>
              <th className="w-44 border-b border-stroke-primary bg-background-secondary px-4 py-3 text-xs font-semibold text-content-secondary">
                Status
              </th>
              <th className="border-b border-stroke-primary bg-background-secondary px-4 py-3 text-xs font-semibold text-content-secondary">
                Keputusan
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-stroke-primary last:border-b-0">
                <td className="px-4 py-4 align-top">
                  <span className="inline-flex rounded-md border border-stroke-primary bg-background-secondary px-2 py-1 tabular-nums text-xs font-medium text-content-secondary">
                    {item.code}
                  </span>
                  <p className="mt-1.5 text-sm font-semibold text-content-primary">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-xs text-content-secondary">
                    {item.categoryName}
                    {!item.active ? " · Barang nonaktif" : ""}
                  </p>
                </td>
                <td className="whitespace-nowrap px-4 py-4 align-top text-content-primary">
                  <span className="font-semibold tabular-nums">
                    {formatNumber(item.jumlah)}
                  </span>{" "}
                  <span className="text-content-secondary">{item.unit}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-4 align-top">
                  <span
                    className={`font-semibold tabular-nums ${
                      item.stock >= item.jumlah
                        ? "text-green-700"
                        : item.stock <= 0
                          ? "text-red-700"
                          : "text-amber-700"
                    }`}
                  >
                    {formatNumber(item.stock)}
                  </span>{" "}
                  <span className="text-content-secondary">{item.unit}</span>
                </td>
                <td className="px-4 py-4 align-top">
                  <PermintaanItemStatusBadge status={item.status} />
                  {item.status === "APPROVED" ? (
                    <p className="mt-1.5 text-xs text-content-secondary">
                      Disetujui {formatNumber(item.jumlahDisetujui)}{" "}
                      {item.jumlahDisetujui < item.jumlah
                        ? `dari ${formatNumber(item.jumlah)} `
                        : ""}
                      {item.unit}
                    </p>
                  ) : null}
                  {item.catatan ? (
                    <p className="mt-1.5 max-w-[220px] text-xs italic leading-relaxed text-content-secondary">
                      &ldquo;{item.catatan}&rdquo;
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-4 align-top">
                  {item.status === "PENDING" ? (
                    readOnly ? (
                      <p className="text-xs text-content-secondary">
                        Menunggu keputusan
                      </p>
                    ) : (
                    <div className="space-y-2">
                      <div>
                        <label
                          htmlFor={`qty-${item.id}`}
                          className="mb-1 block text-xs font-medium text-content-secondary"
                        >
                          Jumlah disetujui
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            id={`qty-${item.id}`}
                            type="number"
                            min={1}
                            max={item.jumlah}
                            step={1}
                            value={qtyById[item.id] ?? ""}
                            onChange={(event) =>
                              setQtyById((previous) => ({
                                ...previous,
                                [item.id]: event.target.value,
                              }))
                            }
                            disabled={isPending}
                            className="h-9 w-20 rounded-lg border border-stroke-primary px-2.5 text-sm font-semibold text-content-primary tabular-nums focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/15 disabled:bg-background-secondary"
                          />
                          <span className="text-xs text-content-secondary">{item.unit}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleApprove(item)}
                          disabled={isPending || item.stock <= 0}
                          className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-green-600 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <IconCheck size={14} stroke={2.2} aria-hidden="true" />
                          Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(item)}
                          disabled={isPending}
                          className={adminBtnSmall}
                        >
                          <IconX size={14} stroke={2.2} aria-hidden="true" />
                          Tolak
                        </button>
                      </div>
                    </div>
                    )
                  ) : (
                    <p className="text-xs text-content-secondary">
                      Sudah diputuskan
                    </p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pendingItems.length > 0 ? (
        <div className="flex flex-col gap-2 border-t border-stroke-primary bg-background-secondary/50 px-4 py-3.5 text-xs text-content-secondary sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p>
            {pendingItems.length} barang menunggu keputusan &middot;{" "}
            {formatNumber(pendingTotal)} unit belum diputuskan.
          </p>
          {isPending ? (
            <p className="inline-flex items-center gap-2 font-medium text-blue-700">
              <span
                aria-hidden="true"
                className="size-3.5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600"
              />
              Menyimpan keputusan...
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
