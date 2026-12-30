import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/placeholder-page";

export const metadata: Metadata = {
  title: "Permintaan",
  description:
    "Fitur pengajuan dan pemantauan permintaan barang persediaan Kesra.",
};

export default function PermintaanPage() {
  return (
    <PlaceholderPage
      eyebrow="Bagian Kesejahteraan Rakyat"
      title="Permintaan Barang"
      description="Ajukan dan pantau permintaan barang persediaan Kesra dalam satu tempat."
      icon="permintaan"
      featureName="Fitur Permintaan Segera Hadir"
      featureDescription="Halaman ini sedang disiapkan untuk membantu unit kerja mengajukan permintaan barang persediaan dan memantau statusnya secara transparan."
      points={[
        "Formulir pengajuan permintaan barang persediaan",
        "Pemantauan status permintaan secara langsung",
        "Riwayat permintaan per unit kerja",
        "Persetujuan berjenjang oleh pejabat berwenang",
      ]}
    />
  );
}
