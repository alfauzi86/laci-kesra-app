import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/placeholder-page";

export const metadata: Metadata = {
  title: "Admin",
  description: "Pengelolaan data barang dan persediaan LACI KESRA.",
};

export default function AdminPage() {
  return (
    <PlaceholderPage
      eyebrow="Bagian Kesejahteraan Rakyat"
      title="Halaman Admin"
      description="Kelola data barang, kategori, dan stok persediaan Kesra."
      icon="admin"
      featureName="Fitur Admin Segera Hadir"
      featureDescription="Halaman ini akan menjadi ruang pengelolaan data inventaris bagi administrator, mulai dari pencatatan barang hingga penyesuaian stok."
      points={[
        "Tambah, ubah, dan hapus data barang",
        "Pengelolaan kategori dan satuan barang",
        "Pengaturan stok minimum per barang",
        "Penyesuaian stok masuk dan keluar",
      ]}
    />
  );
}
