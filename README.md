# Website Pemesanan Online Dapoer Rosita

Website katalog menu & pemesanan langsung ke WhatsApp untuk **Dapoer Rosita**, dilengkapi halaman Admin untuk mengelola menu, kategori, harga, varian, upload foto makanan, dan pencatatan keuangan harian.

## Setup Supabase (Database & Storage Foto)

1. Buat project baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor** di dashboard Supabase, lalu copy-paste & jalankan isi file [`supabase/schema.sql`](./supabase/schema.sql).
   - Script ini membuat tabel `settings`, `admins`, `categories`, `menus`, `finance_entries`, mengisi 6 kategori & pengaturan awal Dapoer Rosita, serta membuat bucket Storage publik `menu-images`.
   - Tabel `menus` sengaja dimulai kosong agar kamu bisa menambah menu & fotonya manual lewat halaman Admin.
3. Buat file `.env.local` di root proyek (contoh ada di `.env.example`):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://PROJECT-ID.supabase.co
   SUPABASE_SECRET_KEY=sb_secret_...
   ADMIN_DEFAULT_USERNAME=admin
   ADMIN_DEFAULT_PASSWORD=rosita123
   ADMIN_SESSION_SECRET=ganti-dengan-string-acak-minimal-32-karakter
   ```
   *(Jika memakai key lama Supabase `service_role`, bisa isi di `SUPABASE_SECRET_KEY` atau `SUPABASE_SERVICE_ROLE_KEY`.)*

## Cara Menjalankan di Komputer Lokal

1. Install dependensi:
   ```bash
   npm install
   ```
2. Jalankan mode pengembangan:
   ```bash
   npm run dev
   ```
3. Buka di browser:
   - Halaman Pembeli: `http://localhost:3000`
   - Halaman Admin: `http://localhost:3000/admin`

## Login Halaman Admin Default

- **Username:** `admin`
- **Password:** `rosita123`

Password bisa langsung diganti kapan saja melalui tab **Pengaturan Warung** di halaman Admin.

## Deploy ke Vercel

1. Hubungkan repository GitHub ke Vercel.
2. Masukkan environment variables yang sama seperti `.env.local` di **Project Settings → Environment Variables**.
3. Deploy — seluruh data menu, keuangan, dan foto langsung tersimpan permanen di Supabase.
