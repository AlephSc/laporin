# Evaluasi & Catatan Debugging — Laporin (UKK RPL P3)

## 1. Bug & Masalah yang Ditemukan dan Diperbaiki

| # | Lokasi / Kasus | Penyebab | Perbaikan | Status |
|---|---|---|---|---|
| 1 | [next.config.ts](file:///var/lib/openbot/OpenBot/Shared/ukk-rpl-2026/laporin/next.config.ts#L2) | Path import mengarah ke `./lib/security-headers` padahal modul berada di `./lib/server/security-headers` | Mengubah import ke `./lib/server/security-headers` sehingga `next typegen`, `tsc`, dan Next server memuat header CSP/HSTS dengan benar | Selesai |
| 2 | [CrudManager.tsx](file:///var/lib/openbot/OpenBot/Shared/ukk-rpl-2026/laporin/app/components/CrudManager.tsx) | Elemen `<textarea>` tidak meneruskan batas `maxLength`, dan atribut `min`/`max`/`step` terpasang ke input non-numerik | Menambahkan `maxLength={field.maxLength}` pada `<textarea>` serta membatasi `min`/`max`/`step` hanya untuk `field.type === "number"` | Selesai |
| 3 | [admin/kategori/page.tsx](file:///var/lib/openbot/OpenBot/Shared/ukk-rpl-2026/laporin/app/(workspace)/admin/kategori/page.tsx) | Tombol header menuju anchor `#kategori` tidak ada target elemennya (dead link) + impor `Plus` tidak terpakai | Mengarahkan tombol aksi ke `/admin/histori` dan menghapus impor `Plus` agar `eslint` bersih (0 warning) | Selesai |
| 4 | [app/login/page.tsx](file:///var/lib/openbot/OpenBot/Shared/ukk-rpl-2026/laporin/app/login/page.tsx) | Keamanan kredensial demo di build produksi | Kredensial demo hanya dikirim ke client saat `NODE_ENV !== "production"` atau `LAPORIN_SHOW_DEMO=1` | Selesai |
| 5 | Keterbatasan RAM kontainer lokal saat `next build` | Kontainer uji memiliki RAM total 1,97 GB + swap penuh terpakai layanan latar, sehingga worker build lokal terkena batas memori OS (`SIGKILL` / exit 137) | Verifikasi lokal mencakup `tsc --noEmit`, `eslint .`, `next typegen`, seluruh suite tes PostgreSQL, serta uji `next dev`; build produksi penuh dijalankan dan lolos di Vercel build server | Diketahui & Mitigasi |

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
