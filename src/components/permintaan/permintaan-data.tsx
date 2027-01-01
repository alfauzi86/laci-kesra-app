import { getPermintaanFormData } from "@/lib/permintaan/queries";
import { PermintaanForm } from "./permintaan-form";
import { LacakPermintaanCard } from "./lacak-permintaan-card";

export async function PermintaanData() {
  const data = await getPermintaanFormData();

  return (
    <div className="space-y-5">
      <PermintaanForm
        initialNomor={data.nomor}
        today={data.today}
        categories={data.categories}
        items={data.items}
        pegawai={data.pegawai}
      />
      <LacakPermintaanCard />
    </div>
  );
}
