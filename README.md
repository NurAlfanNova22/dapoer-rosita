# Website Pemesanan Online Dapoer Rosita

Website katalog menu & pemesanan langsung ke WhatsApp untuk **Dapoer Rosita**, dilengkapi halaman Admin untuk mengelola menu, kategori, harga, varian, status stok, dan upload foto makanan.

## Cara Menjalankan di Komputer Lokal

1. Install dependensi (jika belum):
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

## Database & Penyimpanan

- Menggunakan **SQLite** bawaan Node.js (`node:sqlite`) yang tersimpan otomatis di `data/dapoer-rosita.db` dengan tabel `settings`, `admins`, `categories`, dan `menus`.
- Foto menu yang diunggah lewat halaman Admin tersimpan di folder `uploads/`.

## Fitur Utama

- **49 Menu Dapoer Rosita** terisi otomatis dalam 6 kategori (Paket Hemat + Es Teh, Paket Reguler, Menu Tanpa Nasi, Menu Tusukan, Menu Extra, Minuman).
- **Pilihan Varian Otomatis** (Paha Atas/Bawah, Lele Bakar/Goreng, Jeruk/Teh Es/Hangat) supaya karyawan tidak perlu tanya balik di WhatsApp.
- **Checkout ke WhatsApp (`081335257313`)** dengan format template rapi (Daftar pesanan, total, nama pemesan, diantar/diambil, alamat pengantaran, cash/qris, catatan).
- **Halaman Admin Ramah HP**:
  - Tambah, edit, hapus menu, harga, deskripsi, varian, dan upload foto langsung dari galeri / folder `foto/`.
  - Filter **Belum Ada Foto** untuk memudahkan pemasangan foto satu per satu.
  - Tombol cepat **Tersedia / Habis** per menu & status **Warung Buka / Tutup**.
  - Kelola kategori (tambah, ubah, atur urutan, hapus).
  - Pengaturan warung (No WA, Google Maps, jam buka, info ongkir, ubah password).
