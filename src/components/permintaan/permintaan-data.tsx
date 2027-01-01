import { getPermintaanFormData } from "@/lib/permintaan/queries";
import { getStringParam } from "@/lib/admin/shared";
import type { RawSearchParams } from "@/lib/inventory/params";
import { PermintaanForm } from "./permintaan-form";
import { LacakPermintaanCard } from "./lacak-permintaan-card";

export async function PermintaanData({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const [data, raw] = await Promise.all([
    getPermintaanFormData(),
    searchParams,
  ]);
  const nomor = getStringParam(raw.nomor).trim().toUpperCase().slice(0, 30);

  return (
    <div className="space-y-5">
      <PermintaanForm
        initialNomor={data.nomor}
        today={data.today}
        categories={data.categories}
        items={data.items}
        pegawai={data.pegawai}
      />
      <LacakPermintaanCard
        initialNomor={nomor}
        today={data.today}
        categories={data.categories}
        items={data.items}
        pegawai={data.pegawai}
      />
    </div>
  );
}
