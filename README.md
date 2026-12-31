# LACI KESRA

**Layanan Administrasi dan Catatan Inventaris Kesra** — Bagian Kesejahteraan Rakyat, Sekretariat Daerah Kabupaten Kediri.

Tahap pertama aplikasi ini berisi satu halaman **Dashboard Inventaris** yang menampilkan ringkasan stok dan daftar persediaan barang. Halaman **Permintaan** dan **Admin** sudah tersedia sebagai placeholder untuk pengembangan berikutnya.

## Fitur

- Ringkasan total jenis barang, stok tersedia, stok menipis, dan stok habis.
- Pencarian barang berdasarkan nama atau kode, dengan pembaruan otomatis setelah berhenti mengetik.
- Filter kategori dengan dropdown yang mendukung navigasi papan ketik.
- Tabel persediaan responsif: tabel di tablet/desktop dan kartu ringkas di ponsel.
- Pagination dengan pilihan jumlah baris per halaman (10, 20, 50).
- State pencarian, filter, halaman, dan jumlah baris tersimpan di URL sehingga mudah dibagikan atau dimuat ulang.
- Warna status mengikuti IDDS: hijau untuk **Tersedia**, kuning untuk **Menipis**, merah untuk **Habis**, selalu disertai ikon dan teks.
- Tampilan mengikuti INA Digital Design System (IDDS), dengan navigasi atas di desktop dan navigasi bawah di ponsel.

## Teknologi

- [Next.js 16](https://nextjs.org) (App Router, TypeScript, Cache Components)
- [React 19](https://react.dev)
- [Prisma 7](https://www.prisma.io) + PostgreSQL / Prisma Postgres
- [Tailwind CSS v4](https://tailwindcss.com) dengan token [IDDS](https://design.inadigital.go.id)
- `@idds/react` dan `@idds/styles`
- `@tabler/icons-react`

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

Seed bersifat idempoten (menggunakan `upsert`) dan mengisi 48 jenis barang dalam 6 kategori: 30 tersedia, 11 menipis, dan 7 habis.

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
  schema.prisma        Model Category dan Item
  seed.ts              Seed data contoh
src/
  app/
    page.tsx           Dashboard Inventaris (/)
    permintaan/        Placeholder Permintaan (/permintaan)
    admin/             Placeholder Admin (/admin)
    layout.tsx         Shell aplikasi, metadata, font, IDDS CSS
    globals.css        Token Tailwind, latar halaman, penyesuaian kecil
    error.tsx          Tampilan galat saat data gagal dimuat
    not-found.tsx      Halaman 404
  components/
    dashboard/         Ringkasan, filter, tabel/kartu, pagination, skeleton
    layout/            Header, navigasi bawah, footer
    placeholder-page.tsx
  data/inventory.ts    Data contoh kategori dan barang
  lib/inventory/       Tipe, aturan status, parsing query URL, query Prisma
  lib/prisma.ts        Singleton Prisma Client dengan adapter pg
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

   Seed hanya diperlukan jika ingin data contoh. Untuk penggunaan nyata, data dapat diisi melalui halaman Admin pada tahap berikutnya.

> Jangan meng-commit `.env` atau kredensial basis data. Berkas `.env.example` hanya berisi contoh format.

## Catatan Tahap Berikutnya

- Halaman `/permintaan` dan `/admin` masih berupa tampilan placeholder.
- Belum ada autentikasi/otorisasi; halaman Admin perlu dilindungi sebelum fitur pengelolaan data ditambahkan.
- Belum ada fitur tambah/ubah/hapus barang maupun transaksi stok masuk/keluar.
- Data saat ini adalah data contoh untuk keperluan demonstrasi dan verifikasi tampilan.
