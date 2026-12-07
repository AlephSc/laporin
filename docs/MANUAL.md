# Manual Penggunaan & Instalasi — Laporin

Panduan menjalankan Laporin di lingkungan lokal (PostgreSQL atau PGlite) maupun produksi (Vercel + Neon), serta panduan singkat Admin dan Siswa.

---

## 1. Instalasi Lingkungan Lokal

### Prasyarat
- Node.js **20.9+** (disarankan Node 22/24 LTS) dan npm **10+**
- PostgreSQL **14+** (atau biarkan `DATABASE_URL` kosong untuk mode PGlite otomatis)

### Langkah Menjalankan (PostgreSQL Lokal)

```bash
cd laporin
npm install
cp .env.example .env
# Edit .env: isi DATABASE_URL dan AUTH_SECRET (minimal 32 karakter acak)

# Buat database dan terapkan skema + data contoh
createdb lapirin_atau_laporin   # sesuaikan dengan nama DB di .env
psql "$DATABASE_URL" -f db/schema.sql
psql "$DATABASE_URL" -f db/seed.sql

# Verifikasi otomatis sebelum jalan
npm run check
npm run dev
```

Buka `http://localhost:3000`.

### Menjalankan Tanpa Server PostgreSQL (PGlite Lokal)
Kosongkan `DATABASE_URL` di `.env` (atau hapus barisnya) dan pastikan `AUTH_SECRET` terisi (atau di mode `next dev`, fallback rahasia lokal aktif). Saat aplikasi pertama kali diakses, skema `db/schema.sql` dan `db/seed.sql` dimuat ke folder `.data/pglite`.

---

## 2. Menjalankan di Produksi (Vercel + Neon)

1. Siapkan database Neon PostgreSQL, lalu jalankan `db/schema.sql` dan `db/seed.sql` satu kali.
2. Di pengaturan Environment Variables Vercel, isi:
   - `DATABASE_URL`: string koneksi Neon (`sslmode=require`)
   - `AUTH_SECRET`: hasil `openssl rand -base64 48` (wajib minimal 32 karakter)
   - Jangan aktifkan `LAPORIN_SHOW_DEMO=1` di produksi publik.
3. Build dan deploy otomatis berjalan setiap push ke branch `main`.

---

## 3. Akun Demo (`db/seed.sql` — Data Contoh)

> Akun berikut hanyalah **data contoh** untuk pengujian awal. Segera ubah atau nonaktifkan sebelum dipakai secara publik.

| Peran | Pengenal Login | Kata Sandi | Keterangan |
|---|---|---|---|
| **Admin** | Username: `admin` | `Admin#2026` | Pengelola aspirasi & kategori |
| **Siswa 1** | NIS: `1001` | `Siswa#2026` | Alya Putri (`XII RPL 1`) |
| **Siswa 2** | NIS: `1002` | `Siswa#2026` | Bagas Pratama (`XII RPL 2`) |
| **Siswa 3** | NIS: `1003` | `Siswa#2026` | Citra Lestari (`XII TKJ 1`) |

---

## 4. Panduan Pengguna

### Untuk Siswa
1. Buka `/login`, pilih peran **Siswa**, masukkan **NIS** dan kata sandi.
2. Pada **Beranda** (`/siswa`), lihat ringkasan jumlah dan **Progres perbaikan** laporan Anda.
3. Buka menu **Ajukan Aspirasi** (`/siswa/aspirasi`), pilih **Kategori sarana**, ketik **Lokasi** (maks 50 karakter) dan **Keterangan kerusakan** (maks 50 karakter), lalu klik **Kirim aspirasi**.
4. Buka **Histori Saya** (`/siswa/histori`) atau klik **Detail** pada baris laporan untuk melihat status (`Menunggu`, `Proses`, `Selesai`) serta **Umpan balik admin**.

### Untuk Admin
1. Buka `/login`, pilih peran **Admin**, masukkan **Username** dan kata sandi.
2. Pada **Dashboard** (`/admin`), gunakan bilah filter untuk menyaring laporan per **tanggal** (`Dari`/`Sampai`), **bulan**, **NIS/nama siswa**, **kategori**, atau **status**.
3. Klik **Tindak lanjut** pada salah satu laporan (`/admin/aspirasi/[id]`), pilih status berikutnya (`Menunggu → Proses → Selesai`), isi **Umpan balik admin** (wajib jika menandai `Selesai`), lalu klik **Simpan**.
4. Buka **Histori Aspirasi** (`/admin/histori`) untuk meninjau riwayat berdasar waktu pembaruan terakhir.
5. Buka **Kategori** (`/admin/kategori`) untuk menambah, mengubah, atau menghapus kategori yang belum dipakai laporan.
