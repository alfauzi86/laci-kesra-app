# LACI KESRA

**Layanan Administrasi dan Catatan Inventaris Kesra** — Bagian Kesejahteraan Rakyat, Sekretariat Daerah Kabupaten Kediri.

Aplikasi ini mencakup **Dashboard Inventaris**, formulir **Permintaan Barang** untuk pegawai, dan **Panel Admin** untuk mengelola permintaan, persediaan, kategori, pegawai, serta laporan.

## Fitur

### Dashboard dan Permintaan (publik)
- Ringkasan total jenis barang, stok tersedia, stok menipis, dan stok habis.
- Pencarian barang berdasarkan nama atau kode, filter kategori, pagination, dan state di URL.
- Formulir permintaan barang dengan nomor otomatis, pilihan pegawai aktif, dan validasi stok.
- **Lacak permintaan** (di halaman `/permintaan`): cari berdasarkan nomor permintaan dan kode akses 8 karakter yang ditampilkan setelah permintaan dikirim untuk melihat status dan rincian barang. Pemohon dapat **mengubah** atau **membatalkan** permintaannya selama status masih **Menunggu**.
- Tabel persediaan responsif dan tampilan mengikuti INA Digital Design System (IDDS).

### Panel Admin (`/admin`, dilindungi login admin)
- Ringkasan permintaan menunggu, stok menipis/habis, barang aktif, dan pegawai aktif.
- **Peringatan stok menipis/habis** berupa banner di dashboard admin dengan tautan langsung ke pengelolaan stok.
- **Permintaan**: filter status (termasuk *Dibatalkan*), pencarian, persetujuan penuh atau sebagian per barang, penolakan per barang, setujui/tolak semua, serta pembatalan (void) oleh admin. Stok berkurang otomatis dan tercatat sebagai barang keluar saat disetujui. Nama admin yang memutuskan (`diputuskanOleh`) ikut tercatat.
- **Barang**: tambah, ubah, nonaktifkan/aktifkan, dan hapus barang yang belum memiliki riwayat. Tersedia **impor massal** CSV/Excel (`.xlsx`) dengan kolom `kode`, `nama`, `kategori`, `satuan`, `stok_minimum`, `stok_awal` (kategori/satuan baru dibuat otomatis; kode yang sudah ada diperbarui tanpa mengubah stok) serta **ekspor data master** Excel (Barang, Kategori, Satuan, Pegawai) dan unduhan template CSV.
- **Stok**: catat barang masuk/keluar manual, **penyesuaian stok (stock opname)** dengan alasan yang tercatat sebagai transaksi `ADJUSTMENT`, filter jenis transaksi/kategori/barang/tanggal, serta riwayat pergerakan stok.
- **Kategori**, **Satuan**, dan **Pegawai**: tambah, ubah, nonaktifkan/aktifkan, dan hapus data yang belum dipakai.
- **Laporan**: laporan stok, barang masuk, barang keluar, dan permintaan (rincian per barang, termasuk status *Dibatalkan*) dengan filter tanggal/kategori. Kop laporan mengikuti pengaturan instansi dan dapat dicetak/disimpan sebagai PDF melalui dialog cetak peramban atau diunduh sebagai Excel (`.xlsx`).
- **Pengaturan** (`/admin/pengaturan`): nama instansi, alamat, kontak, dan penandatangan laporan.
- **Akun Admin** (`/admin/akun`, khusus Super Admin): kelola beberapa akun admin dengan peran **Super Admin**, **Admin**, dan **Pengamat (VIEWER)**; reset kata sandi, nonaktifkan, atau hapus akun. Kredensial `ADMIN_USERNAME`/`ADMIN_PASSWORD` dari environment tetap berlaku sebagai Super Admin cadangan.
- **Audit** (`/admin/audit`): log aktivitas admin dan publik (login/logout, keputusan permintaan, perubahan barang/stok/kategori/satuan/pegawai/pengaturan/akun) dengan filter pencarian, pelaku, dan jenis aktivitas.

## Teknologi

- [Next.js 16](https://nextjs.org) (App Router, TypeScript, Cache Components)
- [React 19](https://react.dev)
- [Prisma 7](https://www.prisma.io) + PostgreSQL / Prisma Postgres
- [Tailwind CSS v4](https://tailwindcss.com) dengan token [IDDS](https://design.inadigital.go.id)
- `@idds/react` dan `@idds/styles`
- `@tabler/icons-react`
- `exceljs` untuk ekspor laporan Excel

## Menjalankan di Lokal

### Prasyarat

- Node.js 20.19+, 22.12+, atau 24+ (sesuai syarat Prisma 7 dan Next.js 16)
- npm
- Basis data PostgreSQL, atau server PostgreSQL lokal dari Prisma CLI (lihat di bawah)

### 1. Instal dependensi

```bash
npm install
```

Perintah `postinstall` akan menjalankan `prisma generate` untuk membuat Prisma Client di `src/generated/prisma`.

### 2. Siapkan basis data

Salin `.env.example` menjadi `.env`. Untuk pengembangan lokal, jalankan Prisma Postgres lokal:

```bash
npx prisma dev -d -n laci-kesra
npx prisma dev ls
```

Salin `DATABASE_URL` dan `SHADOW_DATABASE_URL` yang ditampilkan ke `.env`. Port database dan database bayangan biasanya bersebelahan (contoh `51214` dan `51215`):

```env
DATABASE_URL="postgres://postgres:postgres@localhost:51214/template1?sslmode=disable"
SHADOW_DATABASE_URL="postgres://postgres:postgres@localhost:51215/template1?sslmode=disable"
```

> Server `prisma dev` harus tetap berjalan saat aplikasi dipakai. Jika sudah berhenti, jalankan lagi dengan `npx prisma dev start laci-kesra`. Jika port berubah, periksa URL terbaru dengan `npx prisma dev ls`.

### 3. Jalankan migrasi dan data contoh

```bash
npm run db:migrate
npm run db:seed
```

Seed bersifat idempoten (menggunakan `upsert`) dan mengisi 48 jenis barang dalam 6 kategori: 30 tersedia, 11 menipis, dan 7 habis, serta 8 nama pegawai contoh.

Untuk masuk ke Panel Admin, isi `ADMIN_USERNAME`, `ADMIN_PASSWORD`, dan `ADMIN_SESSION_SECRET` di `.env` (lihat `.env.example`). Klik menu **Admin** di navigasi lalu masukkan kredensial tersebut.

### 4. Jalankan aplikasi

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

## Skrip

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan Next.js |
| `npm run build` | Menghasilkan Prisma Client lalu membangun aplikasi untuk produksi |
| `npm run start` | Menjalankan hasil build produksi |
| `npm run lint` | Menjalankan ESLint |
| `npm run typecheck` | Memeriksa tipe TypeScript |
| `npm test` | Menjalankan pengujian otomatis (Node test runner via `tsx`) |
| `npm run postinstall` | Menghasilkan Prisma Client (otomatis setelah `npm install`) |
| `npm run db:generate` | Menghasilkan Prisma Client |
| `npm run db:migrate` | Membuat/menerapkan migrasi di lingkungan pengembangan |
| `npm run db:deploy` | Menerapkan migrasi yang sudah ada ke basis data tujuan |
| `npm run db:seed` | Mengisi data contoh |
| `npm run db:studio` | Membuka Prisma Studio |
| `npm run vercel-build` | `prisma generate` + `prisma migrate deploy` + `next build` untuk Vercel |

## Struktur Proyek

```text
prisma/
  migrations/          Berkas migrasi SQL (ikut di-commit)
  schema.prisma        Model Category, Unit, Item, Permintaan, StockMovement, Employee,
                       AdminUser, AuditLog, AppSetting
  seed.ts              Seed data contoh
tests/                 Pengujian unit (Node test runner)
src/
  app/
    page.tsx           Dashboard Inventaris (/)
    permintaan/        Formulir dan pelacakan/pengubahan/pembatalan Permintaan Barang (/permintaan)
    admin/             Panel Admin: ringkasan, permintaan, barang, stok,
                       kategori, satuan, pegawai, laporan, audit,
                       pengaturan, akun
    api/admin/laporan/excel/   Ekspor laporan Excel (.xlsx)
    api/admin/master/          Ekspor data master & template impor CSV
    layout.tsx         Shell aplikasi, metadata, font, IDDS CSS
    globals.css        Token Tailwind, latar halaman, gaya cetak laporan
    error.tsx          Tampilan galat saat data gagal dimuat
    not-found.tsx      Halaman 404
  components/
    admin/             Komponen UI Panel Admin
    auth/              Dialog login dan tombol keluar admin
    dashboard/         Ringkasan, filter, tabel/kartu, pagination, skeleton
    permintaan/        Formulir permintaan barang
    layout/            Header, navigasi bawah, footer
  lib/
    admin/             Query, server actions, helper laporan, dan revalidasi
    auth/              Sesi admin (iron-session) dan validasi akses
    inventory/         Tipe, aturan status, parsing query URL, query Prisma
    permintaan/        Query, tipe, tanggal, dan server action permintaan
    prisma.ts          Singleton Prisma Client dengan adapter pg
```

## Aturan Status Stok

Status tidak disimpan di basis data, melainkan dihitung dari `stock` dan `minimumStock` di `src/lib/inventory/status.ts`:

| Kondisi | Status | Warna |
| --- | --- | --- |
| `stock = 0` | **Habis** | Merah |
| `1 <= stock <= minimumStock` | **Menipis** | Kuning |
| `stock > minimumStock` | **Tersedia** | Hijau |

## Format State URL

| Parameter | Keterangan | Nilai valid | Default |
| --- | --- | --- | --- |
| `q` | Kata kunci nama atau kode barang | Teks, maksimal 80 karakter | Kosong |
| `kategori` | Slug kategori | Slug yang ada di basis data | Semua kategori |
| `page` | Halaman aktif | Bilangan bulat >= 1 | `1` |
| `perPage` | Jumlah baris per halaman | `10`, `20`, `50` | `10` |

Nilai parameter yang tidak valid diabaikan dan dikembalikan ke default. Contoh: `/?q=pulpen&kategori=alat-tulis-kantor&page=1&perPage=20`.

## Deploy ke Vercel

1. Push repositori ini ke GitHub/GitLab/Bitbucket, lalu impor proyek di [Vercel](https://vercel.com/new).
2. Siapkan basis data PostgreSQL. Cara termudah adalah menambahkan **Prisma Postgres** melalui Vercel Marketplace, lalu menghubungkannya ke proyek. Alternatifnya, gunakan PostgreSQL lain (Neon, Supabase, RDS, dan sebagainya).
3. Integrasi Prisma Postgres dari Vercel Marketplace akan mengisi environment variable secara otomatis untuk environment yang dipilih (Production/Preview/Development):
   - `DATABASE_URL` — koneksi langsung, dipakai Prisma CLI untuk migrasi dan seed.
   - `DATABASE_URL_POOLED` — koneksi pooled, dipakai aplikasi untuk traffic runtime (jika tidak ada, aplikasi memakai `DATABASE_URL`).

   Pastikan kedua variabel tersedia untuk **Production** dan **Preview** di Project Settings → Environment Variables.
4. `vercel.json` sudah mengatur Build Command ke `npm run vercel-build`. Skrip ini menjalankan `prisma generate`, `prisma migrate deploy`, lalu `next build`, sehingga tabel dibuat/diperbarui otomatis setiap deploy. Tidak perlu mengubah Build Command di dashboard.
5. Setelah deploy pertama berhasil, data contoh dapat diisi opsional dengan menjalankan `npm run db:seed` menggunakan `DATABASE_URL` produksi:

   ```bash
   DATABASE_URL="postgresql://..." npm run db:seed
   ```

   Seed hanya diperlukan jika ingin data contoh. Untuk penggunaan nyata, data dapat dikelola melalui Panel Admin.

> Jangan meng-commit `.env` atau kredensial basis data. Berkas `.env.example` hanya berisi contoh format.

## Alur Persetujuan Permintaan

- Permintaan baru berstatus **Menunggu** (`PENDING`).
- Admin dapat menyetujui jumlah penuh atau sebagian per barang, menolak barang, atau memproses semua sekaligus.
- Saat barang disetujui, stok dicek ulang di dalam transaksi dan dikurangi sejumlah yang disetujui. Jika jumlah yang disetujui lebih kecil dari jumlah diminta, baris barang tetap berstatus **Disetujui** (`APPROVED`) dengan `jumlahDisetujui` tercatat sebesar jumlah yang disetujui.
- Status permintaan menjadi **Diproses sebagian** (`PARTIAL`) bila masih ada barang yang menunggu keputusan atau ada barang yang disetujui kurang dari jumlah diminta, **Disetujui** (`APPROVED`) bila seluruh barang disetujui penuh, atau **Ditolak** (`REJECTED`) bila seluruh barang ditolak.
- Setiap persetujuan membuat catatan **Barang Keluar** yang terhubung ke permintaan.
- Pemohon dapat membatalkan permintaan melalui kartu **Lacak Permintaan** di halaman Permintaan selama masih **Menunggu**; admin juga dapat membatalkan (void) permintaan berstatus **Menunggu** dari halaman detail. Pembatalan mengubah status menjadi **Dibatalkan** (`CANCELLED`) tanpa mengembalikan stok (stok belum dikurangi).

## Peran dan Keamanan Admin

- Kata sandi akun admin disimpan sebagai hash **scrypt** bersalt acak.
- **Super Admin** memiliki akses penuh, termasuk mengelola akun admin di `/admin/akun`.
- **Admin** dapat melakukan aksi operasional (permintaan, barang, stok, kategori, satuan, pegawai, pengaturan), tetapi tidak dapat mengelola akun.
- **Pengamat (VIEWER)** hanya dapat melihat data; seluruh aksi tulis ditolak di server melalui guard `requireWriterAction`/`requireSuperAdminAction`.
- Akun bawaan dari environment (`ADMIN_USERNAME`/`ADMIN_PASSWORD`) berperan sebagai Super Admin cadangan bila belum ada akun di basis data.

## Catatan Ekspor Laporan

- **Cetak / Simpan PDF** memakai dialog cetak peramban (pilih *Save as PDF*). Tombol ini menyembunyikan navigasi admin dan hanya mencetak area laporan.
- **Unduh Excel** menghasilkan berkas `.xlsx` melalui `/api/admin/laporan/excel` dan memerlukan sesi admin.
- Filter tanggal berlaku untuk laporan barang masuk, barang keluar, dan permintaan. Laporan stok menampilkan kondisi terkini; filter kategori berlaku untuk semua jenis laporan.
