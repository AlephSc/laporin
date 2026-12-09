# Evaluasi & Catatan Debugging — Laporin (UKK RPL P3)

## 1. Bug & Masalah yang Ditemukan dan Diperbaiki

| # | Lokasi / Kasus | Penyebab | Perbaikan | Status |
|---|---|---|---|---|
| 1 | `next.config.ts` | Path import mengarah ke `./lib/security-headers` padahal modul berada di `./lib/server/security-headers` | Import diperbaiki ke `./lib/server/security-headers` sehingga typecheck/build memuat header CSP/HSTS dengan benar | Selesai |
| 2 | `app/components/CrudManager.tsx` | `<textarea>` tidak meneruskan `maxLength`, dan atribut `min`/`max`/`step` terpasang ke input non-numerik | `maxLength` diteruskan ke `<textarea>`; `min`/`max`/`step` hanya untuk input `number` | Selesai |
| 3 | `app/(workspace)/admin/kategori/page.tsx` | Server Component mengirim prop fungsi (`labelOf`, `searchText`, `columns[].render`) ke `CrudManager` (`"use client"`) sehingga berisiko crash RSC; tombol header juga dead-link anchor | Diekstrak wrapper client `app/(workspace)/admin/kategori/KategoriManager.tsx` yang menerima `items` saja; `page.tsx` tetap Server Component; tautan header diarahkan ke `/admin/histori` | Selesai |
| 4 | `app/components/StatusForm.tsx` | `useState` target status tidak sinkron setelah `router.refresh()` sehingga transisi Menunggu→Proses lalu Selesai bisa gagal tanpa reload; tidak ada opsi simpan umpan balik tanpa ubah status | State disinkronkan via `useEffect` saat prop aspirasi berubah; ditambah opsi "tetap status saat ini"; state diperbarui dari respons sukses | Selesai |
| 5 | `app/components/AdminFilters.tsx` | Atribut `min`/`max` tanggal statis pada form GET memblokir perubahan rentang tanggal di browser | `min`/`max` statis dihapus; validasi rentang (`dari > sampai`) tetap ditegakkan server-side dengan pesan error | Selesai |
| 6 | `lib/server/request.ts`, `lib/server/auth.ts` | NIS/ID > batas `int4` PostgreSQL (`2147483647`) bisa memicu error PG `22003` → 500 | Ditambah validasi batas `<= 2_147_483_647` pada `parseId` dan validasi NIS login | Selesai |
| 7 | `lib/server/services/aspirasi.ts`, `app/components/SidebarNav.tsx`, `app/login/LoginForm.tsx`, `app/globals.css` | Guard `actor.nis` belum konsisten; menu "Ajukan Aspirasi" aktif saat membuka detail histori; inline style demo-grid menimpa mobile; style `.textarea[aria-invalid]` belum ada | Guard `!actor.nis` ditambah; highlight sidebar diperbaiki; inline grid demo dihapus; style `textarea[aria-invalid="true"]` ditambah | Selesai |
| 9 | `lib/server/db/index.ts` | Folder `.data/` belum ada saat aplikasi dijalankan pada salinan fresh sehingga PGlite gagal dengan `ENOENT: mkdir .data/pglite` (login 500) | Folder tujuan PGlite dibuat rekursif sebelum PGlite diinisialisasi | Selesai |
| 8 | Build produksi lokal | Build Next.js dapat gagal/berat pada mesin dengan RAM terbatas | Build produksi perlu dijalankan di lingkungan dengan RAM memadai (mis. CI/Vercel). Hasil build lokal dicatat apa adanya saat verifikasi. | Diketahui (tergantung lingkungan) |
| 10 | Deploy domain kustom `laporin.leptopia.web.id` | Domain ditambahkan ke project Vercel sebelum CNAME Cloudflare siap, sehingga verifikasi kepemilikan zona lulus (`verified: true`) tetapi penerbitan sertifikat TLS tidak diulang otomatis → HTTPS gagal handshake dan browser menandai "Not secure" | Domain dilepas dan dipasang ulang pada project Vercel (`DELETE` → `POST /v9/projects/:id/domains`), Vercel langsung menerbitkan sertifikat Let's Encrypt; `http://` kini dialihkan **308** ke `https://` |

## 2. Bukti Pengujian Otomatis & Kualitas Kode

Seluruh pemeriksaan di bawah dijalankan terhadap PostgreSQL lokal (`laporin_test`):

- **`npm run db:self-check` — 12/12 pemeriksaan LULUS:**
  - Idempotensi `db/schema.sql` + `db/seed.sql` (dijalankan 2x tanpa duplikasi)
  - Keberadaan 5 tabel (`admin`, `siswa`, `kategori`, `input_aspirasi`, `aspirasi`)
  - Jumlah baris seed awal (`admin=1`, `siswa=3`, `kategori=5`, `input_aspirasi=3`, `aspirasi=3`)
  - Verifikasi hash scrypt 88 karakter untuk akun contoh `Admin#2026` & `Siswa#2026`
  - Relasi 1:1 `input_aspirasi ↔ aspirasi` konsisten
  - Constraint `UNIQUE` (`admin.username`, `kategori.ket_kategori`, `aspirasi.id_pelaporan`)
  - Constraint `CHECK` (`status` dan aturan wajib `feedback` saat `Selesai`)
  - Constraint `ON DELETE RESTRICT` menolak hapus siswa/kategori yang masih memiliki aspirasi
  - Keberadaan indeks filter (`idx_input_nis`, `idx_input_kat`, `idx_input_created`, `idx_asp_status`, `idx_asp_kat`)
- **6 Suite Tes Layanan (`npm run test`) — 31/31 pemeriksaan LULUS:**
  - `tests/auth.test.mjs` — 8/8 PASS (login admin & siswa, token HMAC-SHA256, lintas peran, kata sandi salah, scrypt)
  - `tests/isolasi-siswa.test.mjs` — 5/5 PASS (siswa hanya melihat aspirasinya sendiri, 404 lintas siswa, ditolak di endpoint admin)
  - `tests/aspirasi.test.mjs` — 4/4 PASS (buat aspirasi atomik dalam transaksi, rollback bila kategori tidak ada, tolak duplikat/validasi >50 karakter, tolak role admin kirim aspirasi siswa)
  - `tests/filter-admin.test.mjs` — 4/4 PASS (filter tanggal, bulan `YYYY-MM`, siswa/NIS, kategori, validasi rentang tanggal terbalik)
  - `tests/status-progress.test.mjs` — 5/5 PASS (alur `Menunggu → Proses → Selesai`, tolak lompat/mundur status `409`, wajib feedback saat `Selesai`, hitung progres persen)
  - `tests/kategori.test.mjs` — 5/5 PASS (CRUD kategori admin, tolak duplikat `409`, tolak hapus kategori terpakai `409 MASIH_DIPAKAI`, tolak akses siswa `403`)
- **Static Check:** `npx tsc --noEmit` (0 error) dan `npm run lint` (`eslint .`, 0 error / 0 warning).
- **Rencana Eksekusi Query (`EXPLAIN ANALYZE` pada `laporin_test`):** filter `status = 'Menunggu'` menggunakan `Index Scan using idx_asp_status on aspirasi a` dengan `Execution Time: 1.456 ms`.

## 3. Rencana Pengembangan Berikutnya

1. Lampiran foto bukti kerusakan sarana (disimpan lokal atau object storage aman dengan validasi MIME dan batas ukuran).
2. Ekspor rekap laporan bulanan ke format CSV/PDF untuk laporan wakil kepala sekolah bidang sarana.
3. Notifikasi internal atau penanda waktu tunggu SLA apabila status `Menunggu` melewati batas hari tertentu.
