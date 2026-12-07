# PRD — Laporin (Aplikasi Pengaduan Sarana Sekolah)

| Atribut | Nilai |
|---|---|
| Produk | Laporin |
| Paket | UKK RPL 2026 — P3 (SPK P3-25/26, KM25.4.1.1) |
| Versi dokumen | 1.0 |
| Tanggal | 7 Desember 2026 |
| Stack | Next.js 16 App Router, React 19, TypeScript, PostgreSQL (`pg`) + PGlite fallback |
| Status | Selesai untuk ruang lingkup UKK |

---

## 1. Ringkasan

Laporin adalah aplikasi web **Pengaduan Sarana Sekolah** untuk dua peran: **Siswa** dan **Admin**. Siswa menyampaikan pengaduan/masukan sarana dan prasarana sekolah lewat formulir, lalu memantau status penyelesaian, umpan balik, histori, dan progres perbaikannya. Admin meninjau seluruh aspirasi dengan filter **per tanggal, per bulan, per siswa, dan per kategori**, mengelola kategori sarana, mengubah status penyelesaian (`Menunggu → Proses → Selesai`), serta mengisi umpan balik.

## 2. Dua Halaman Utama & Hasil yang Diharapkan (SPK P3)

1. **Halaman Form Aspirasi Siswa** (`/siswa/aspirasi`) — siswa memilih kategori sarana, mengisi lokasi dan keterangan singkat (`<= 50` karakter), lalu mengirim pengaduan.
2. **Halaman Umpan Balik & Tindak Lanjut Aspirasi** (`/admin` dan `/admin/aspirasi/[id]`) — admin menyaring daftar aspirasi, mengubah status penyelesaian, dan memberi umpan balik.

| Admin (SPK P3) | Siswa (SPK P3) |
|---|---|
| List aspirasi keseluruhan (per tanggal, per bulan, per siswa, per kategori) | Dapat melihat status penyelesaian |
| Status penyelesaian (`Menunggu → Proses → Selesai`) | Dapat melihat histori aspirasi User |
| Umpan balik aspirasi | Dapat melihat umpan balik aspirasi |
| Histori aspirasi | Dapat melihat progres perbaikan |

## 3. Pengguna & Peran

| Peran | Kebutuhan utama | Hak akses server-side |
|---|---|---|
| **Siswa** (`siswa`) | Melaporkan sarana rusak, melihat status & umpan balik laporan sendiri | Baca kategori, baca/kirim aspirasi milik `nis` sendiri, baca progres milik sendiri. **Ditolak** di `/admin/*`, `/api/kategori` mutasi, `/api/siswa`, dan aspirasi siswa lain. |
| **Admin** (`admin`) | Menyaring laporan masuk, mengubah status & mengisi umpan balik, mengelola kategori | Baca seluruh aspirasi + filter, baca daftar siswa, ubah status/umpan balik, CRUD kategori, lihat histori. **Ditolak** mengirim form aspirasi siswa (`/api/aspirasi` POST). |

## 4. Fitur & Kriteria Terima

### 4.1 Autentikasi & Isolasi Data
- **US-A1**: Login sebagai `siswa` (memakai **NIS** + kata sandi) atau `admin` (memakai **username** + kata sandi) ke ruang kerja masing-masing (`/siswa` atau `/admin`).
- **US-A2**: Logout menghapus cookie sesi HttpOnly `laporin_session` (`SameSite=Lax`, HMAC-SHA256).
- **US-A3**: Kredensial salah mengembalikan pesan umum `401` (`INVALID_CREDENTIALS`), tidak membocorkan eksistensi akun.
- **US-A4**: Siswa hanya melihat aspirasinya sendiri (`i.nis = actor.nis`), baik pada beranda, histori, API `/api/aspirasi/saya`, maupun `/siswa/aspirasi/[id]`.

### 4.2 Form Aspirasi Siswa
- **US-B1**: Siswa memilih `id_kategori`, mengisi `lokasi` (1–50 karakter) dan `ket` (1–50 karakter).
- **US-B2**: Pengiriman membuat baris `input_aspirasi` dan `aspirasi` (status awal `'Menunggu'`) dalam satu transaksi database (`withTransaction`). Jika kategori tidak ada atau validasi gagal, seluruh transaksi di-rollback (tidak ada baris yatim).

### 4.3 Daftar, Filter, Status, & Umpan Balik Admin
- **US-C1**: Admin menyaring daftar aspirasi berdasarkan tanggal (`dari`/`sampai` Asia/Jakarta), bulan (`YYYY-MM`), siswa (`nis` atau nama), kategori, dan status, dengan paginasi `LIMIT/OFFSET` dan index pada kolom filter.
- **US-C2**: Status hanya dapat maju berurutan `Menunggu → Proses → Selesai` (tidak dapat melompat atau mundur; dijaga `SELECT ... FOR UPDATE`).
- **US-C3**: Saat menandai `Selesai`, umpan balik (`feedback`, maks 255 karakter) wajib diisi di UI, service, dan constraint database (`aspirasi_selesai_feedback`).
- **US-C4**: Admin mengelola master `kategori` (tambah, ubah, hapus). Kategori yang masih dipakai laporan ditolak hapus dengan `409 MASIH_DIPAKAI`.

### 4.4 Progres & Histori Siswa
- **US-D1**: Halaman `/siswa` dan `/siswa/histori` menampilkan jumlah `total`, `menunggu`, `proses`, `selesai`, persentase penyelesaian (teks + progress bar), serta histori lengkap terurut terbaru beserta umpan balik admin.

## 5. Daftar Asumsi & Penyesuaian Gambar Kerja `[Asumsi]` / `[Tambahan]`

Bagian ini mendokumentasikan secara terbuka setiap perbedaan antara Gambar Kerja (ERD hal. 4 SPK P3) dan implementasi sistem:

| # | Item di Gambar Kerja PDF | Implementasi di Laporin | Status & Alasan |
|---|---|---|---|
| 1 | `aspirasi.feedback(int,5)` | `varchar(255)` nullable | `[Penyesuaian]` Kolom umpan balik dari admin kepada siswa berisi teks tindak lanjut; tipe `int(5)` pada gambar kerja tidak dapat menampung pesan teks. |
| 2 | `siswa` hanya berisi `nis`, `kelas` | Ditambah `nama varchar(50)` dan `password varchar(100)` | `[Tambahan]` Dibutuhkan agar siswa dapat login sesuai NIS masing-masing dan histori/list admin menampilkan nama pelapor dengan jelas. |
| 3 | `input_aspirasi` dan `aspirasi` tanpa kolom waktu | Ditambah `created_at timestamptz` pada `input_aspirasi` dan `updated_at timestamptz` pada `aspirasi` | `[Tambahan]` Diperlukan sebagai dasar filter admin **per tanggal** dan **per bulan** (dalam zona `Asia/Jakarta`) serta urutan histori terbaru. |
| 4 | Panah `Input Aspirasi → Aspirasi` pada gambar menunjuk baris `id_kategori` | Ditambah `aspirasi.id_pelaporan integer not null unique references input_aspirasi(id_pelaporan)` | `[Tambahan]` Menghubungkan 1:1 setiap entri pengaduan di `input_aspirasi` dengan status/feedback-nya di `aspirasi`. |
| 5 | `admin` tanpa primary key eksplisit & penamaan `Id_pelaporan`/`Id_kategori` | Ditambah `id_admin serial primary key`; penamaan kolom dinormalisasi ke snake_case (`id_pelaporan`, `id_kategori`) | `[Tambahan]` Standar PostgreSQL untuk identifikasi baris sesi admin dan konsistensi query. |
| 6 | Aturan alur status | Urutan wajib `Menunggu → Proses → Selesai` (`409 URUTAN_STATUS`), feedback wajib saat `Selesai` | `[Asumsi]` Menjaga keutuhan alur verifikasi sebelum laporan ditutup. |
| 7 | Data awal seed | 1 admin demo, 3 siswa (`1001..1003`), 5 kategori, 3 aspirasi contoh | `[Data Contoh]` Hanya data simulasi ujian; bukan ketentuan soal. |
