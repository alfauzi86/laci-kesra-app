import { getAdminSession } from "@/lib/auth/session";

const TEMPLATE = [
  "kode,nama,kategori,satuan,stok_minimum,stok_awal",
  "BRG-001,Contoh Barang Pertama,Alat Tulis Kantor,buah,5,20",
  "BRG-002,Contoh Barang Kedua,Konsumsi Rapat,box,2,10",
].join("\r\n");

export async function GET() {
  const session = await getAdminSession();

  if (!session) {
    return new Response("Akses ditolak. Silakan masuk sebagai admin.", {
      status: 401,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  return new Response(TEMPLATE, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="template-impor-barang.csv"',
      "Cache-Control": "no-store",
    },
  });
}
