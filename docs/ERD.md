# ERD & Struktur Data — Laporin

Dokumen ini mereproduksi **Gambar Kerja (ERD)** pada halaman 4 SPK P3 serta mendokumentasikan skema PostgreSQL aktual (`db/schema.sql`) dan penyesuaiannya.

---

## 1. Reproduksi Gambar Kerja Soal (5 Entitas)

```mermaid
erDiagram
    ADMIN {
        int id_admin PK "Tambahan PK"
        varchar50 username UK "Username"
        varchar100 password "Hash scrypt (88 char)"
    }
    SISWA {
        int10 nis PK "nis(int,10)"
        varchar10 kelas "kelas(varchar,10)"
        varchar50 nama "Tambahan: tampilan & filter"
        varchar100 password "Tambahan: login siswa"
    }
    KATEGORI {
        int5 id_kategori PK "Id_kategori(int,5)"
        varchar30 ket_kategori UK "ket_kategori(varchar,30)"
    }
    INPUT_ASPIRASI {
        int5 id_pelaporan PK "Id_pelaporan(int,5)"
        int10 nis FK "nis(int,10)"
        int5 id_kategori FK "id_kategori(int,5)"
        varchar50 lokasi "lokasi(varchar,50)"
        varchar50 ket "ket(varchar,50)"
        timestamptz created_at "Tambahan: dasar filter tanggal/bulan"
    }
    ASPIRASI {
        int5 id_aspirasi PK "id_aspirasi(int,5)"
        int id_pelaporan UK,FK "Tambahan: relasi 1:1 ke Input Aspirasi"
        enum status "Menunggu | Proses | Selesai"
        int5 id_kategori FK "id_kategori(int,5)"
        varchar255 feedback "Gambar: feedback(int,5) -> varchar(255)"
        timestamptz updated_at "Tambahan: waktu tindak lanjut"
    }

    SISWA ||--o{ INPUT_ASPIRASI : "mengirim (nis)"
    KATEGORI ||--o{ INPUT_ASPIRASI : "mengelompokkan"
    INPUT_ASPIRASI ||--|| ASPIRASI : "memiliki status"
    KATEGORI ||--o{ ASPIRASI : "kategori aspirasi"
    ADMIN ||..o{ ASPIRASI : "menindaklanjuti & memberi feedback"
```

---

## 2. Kamus Tabel & Penyesuaian MySQL/Gambar → PostgreSQL

| Tabel | Kolom | Tipe PG | Sumber / Penyesuaian |
|---|---|---|---|
| `admin` | `id_admin`, `username`, `password` | `serial PK`, `varchar(50) unique`, `varchar(100)` | `id_admin` tambahan PK; kata sandi disimpan sebagai hash `scrypt$<salt16>$<digest64>` (88 karakter). |
| `siswa` | `nis`, `kelas`, `nama`, `password` | `integer PK`, `varchar(10)`, `varchar(50)`, `varchar(100)` | `int(10)` di gambar dipetakan ke `integer`; `nama` & `password` ditambahkan agar login siswa dan histori bermakna. |
| `kategori` | `id_kategori`, `ket_kategori` | `serial PK`, `varchar(30) unique` | `Id_kategori(int,5)` dinormalisasi menjadi snake_case PG. |
| `input_aspirasi` | `id_pelaporan`, `nis`, `id_kategori`, `lokasi`, `ket`, `created_at` | `serial PK`, `integer FK`, `integer FK`, `varchar(50)`, `varchar(50)`, `timestamptz` | FK memakai `on delete restrict`; `created_at` ditambahkan untuk filter tanggal/bulan `Asia/Jakarta`. |
| `aspirasi` | `id_aspirasi`, `id_pelaporan`, `status`, `id_kategori`, `feedback`, `updated_at` | `serial PK`, `integer unique FK`, `text CHECK`, `integer FK`, `varchar(255)`, `timestamptz` | `enum "Menunggu;Proses;Selesai"` dipetakan ke `text + CHECK`; `feedback(int,5)` di gambar disesuaikan menjadi `varchar(255)` karena berisi teks umpan balik; constraint `aspirasi_selesai_feedback` mewajibkan `feedback` terisi saat status `Selesai`. |

---

## 3. Index Kolom Filter & Urutan

| Index | Target | Alasan |
|---|---|---|
| `idx_input_nis` | `input_aspirasi(nis)` | Mempercepat filter **per siswa** dan isolasi histori siswa (`i.nis = $1`). |
| `idx_input_kategori` | `input_aspirasi(id_kategori)` | Mempercepat filter **per kategori** dan hitungan pemakaian kategori. |
| `idx_input_created` | `input_aspirasi(created_at desc)` | Mempercepat filter rentang **per tanggal/bulan** dan urutan laporan terbaru. |
| `idx_asp_status` | `aspirasi(status)` | Mempercepat filter status (`Menunggu`/`Proses`/`Selesai`) dan agregasi statistik. |
| `idx_asp_kategori` | `aspirasi(id_kategori)` | Mendukung join/filter pada tabel `aspirasi`. |
| `idx_asp_updated` | `aspirasi(updated_at desc)` | Mempercepat halaman `/admin/histori` yang diurutkan berdasar pembaruan terakhir. |
