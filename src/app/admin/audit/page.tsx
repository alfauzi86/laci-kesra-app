import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { IconHistory, IconSearch } from "@tabler/icons-react";
import { AdminPagination } from "@/components/admin/pagination";
import {
  adminBtnPrimary,
  adminCardClass,
  adminInputClass,
  adminTableClass,
  adminTdClass,
  adminThClass,
} from "@/components/admin/styles";
import {
  getAuditActors,
  getAuditLogListData,
} from "@/lib/admin/queries/audit";
import { formatDateTimeId, getStringParam } from "@/lib/admin/shared";
import type { RawSearchParams } from "@/lib/inventory/params";

export const metadata: Metadata = {
  title: "Log Aktivitas",
};

const PER_PAGE = 20;

const ACTION_GROUPS: Array<{ value: string; label: string }> = [
  { value: "", label: "Semua aktivitas" },
  { value: "auth", label: "Autentikasi" },
  { value: "permintaan", label: "Permintaan" },
  { value: "barang", label: "Barang" },
  { value: "stok", label: "Stok" },
  { value: "kategori", label: "Kategori" },
  { value: "satuan", label: "Satuan" },
  { value: "pegawai", label: "Pegawai" },
  { value: "pengaturan", label: "Pengaturan" },
  { value: "admin_user", label: "Akun Admin" },
];

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  VIEWER: "Pengamat",
  PUBLIK: "Publik",
};

type AuditPageProps = {
  searchParams: Promise<RawSearchParams>;
};

export default function AdminAuditPage({ searchParams }: AuditPageProps) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AuditContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AuditContent({ searchParams }: AuditPageProps) {
  const raw = await searchParams;
  const q = getStringParam(raw.q).trim();
  const actor = getStringParam(raw.actor).trim();
  const action = getStringParam(raw.action).trim();
  const parsedPage = Number.parseInt(getStringParam(raw.page), 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [data, actors] = await Promise.all([
    getAuditLogListData({ q, actor, action, page, perPage: PER_PAGE }),
    getAuditActors(),
  ]);

  return (
    <section className={`${adminCardClass} overflow-hidden`}>
      <div className="flex items-start gap-3 border-b border-neutral-200/80 px-4 py-4 sm:px-5">
        <span
          aria-hidden="true"
          className="hidden size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"
        >
          <IconHistory size={20} stroke={1.9} />
        </span>
        <div>
          <h2 className="text-base font-bold tracking-[-0.01em] text-neutral-900">
            Log Aktivitas
          </h2>
          <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-neutral-500 sm:text-sm">
            Catatan jejak audit perubahan data dan keputusan yang dilakukan
            admin maupun pemohon.
          </p>
        </div>
      </div>

      <div className="border-b border-neutral-200/80 px-4 py-3.5 sm:px-5">
        <form
          method="get"
          action="/admin/audit"
          className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[1fr_170px_190px_auto]"
        >
          <div>
            <label htmlFor="audit-q" className="sr-only">
              Cari aktivitas
            </label>
            <input
              id="audit-q"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Cari deskripsi, pelaku, atau nomor referensi..."
              className={adminInputClass}
            />
          </div>
          <div>
            <label htmlFor="audit-actor" className="sr-only">
              Pelaku
            </label>
            <select id="audit-actor" name="actor" defaultValue={actor} className={adminInputClass}>
              <option value="">Semua pelaku</option>
              {actors.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="audit-action" className="sr-only">
              Jenis aktivitas
            </label>
            <select id="audit-action" name="action" defaultValue={action} className={adminInputClass}>
              {ACTION_GROUPS.map((group) => (
                <option key={group.value} value={group.value}>
                  {group.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button type="submit" className={adminBtnPrimary}>
              <IconSearch size={16} stroke={2} aria-hidden="true" />
              Filter
            </button>
            {q || actor || action ? (
              <Link
                href="/admin/audit"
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
            Belum ada aktivitas tercatat
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            Ubah filter untuk melihat aktivitas lainnya.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className={adminTableClass}>
              <caption className="sr-only">Daftar log aktivitas admin dan publik</caption>
              <thead>
                <tr>
                  <th scope="col" className={adminThClass}>Waktu</th>
                  <th scope="col" className={adminThClass}>Pelaku</th>
                  <th scope="col" className={adminThClass}>Aksi</th>
                  <th scope="col" className={adminThClass}>Deskripsi</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-blue-50/30">
                    <td className={`${adminTdClass} whitespace-nowrap text-xs text-neutral-600`}>
                      {formatDateTimeId(row.createdAt)}
                    </td>
                    <td className={adminTdClass}>
                      <p className="text-sm font-semibold text-neutral-900">{row.actor}</p>
                      <p className="text-xs text-neutral-500">
                        {row.actorRole
                          ? ROLE_LABEL[row.actorRole] ?? row.actorRole
                          : "-"}
                      </p>
                    </td>
                    <td className={adminTdClass}>
                      <span className="inline-flex rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-[11px] font-medium text-neutral-700">
                        {row.action}
                      </span>
                    </td>
                    <td className={`${adminTdClass} max-w-[440px] text-sm leading-relaxed text-neutral-700`}>
                      {row.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <AdminPagination
            basePath="/admin/audit"
            params={{
              q: q || undefined,
              actor: actor || undefined,
              action: action || undefined,
            }}
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            label="aktivitas"
          />
        </>
      )}
    </section>
  );
}

function PageSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-[30rem] animate-pulse rounded-2xl border border-neutral-200/70 bg-white/70"
    />
  );
}
