# Dokumentasi Modul Program — Laporin

Dokumen ini merinci setiap modul aplikasi beserta **Input**, **Proses**, **Output**, serta daftar **fungsi, prosedur, dan method** yang digunakan sesuai langkah kerja UKK RPL P3.

---

## Ringkasan Arsitektur Modul

| Kelompok | Lokasi | Tanggung Jawab |
|---|---|---|
| Autentikasi & Sesi | `lib/server/auth.ts`, `app/api/auth/*`, `proxy.ts` | Login dua peran (admin/siswa), hash scrypt, cookie HMAC HttpOnly, penjagaan route |
| Manajemen Aspirasi & Progres | `lib/server/services/aspirasi.ts`, `app/api/aspirasi/*`, `app/api/progres/route.ts` | Pengiriman laporan atomik, filter admin, isolasi siswa, transisi status, umpan balik, progres |
| Manajemen Kategori | `lib/server/services/kategori.ts`, `app/api/kategori/*` | CRUD kategori sarana dan proteksi kategori terpakai (`RESTRICT`) |
| Daftar Siswa | `lib/server/services/siswa.ts`, `app/api/siswa/route.ts` | Daftar siswa ringkas untuk keperluan filter admin |
| Infrastruktur DB, HTTP & Validasi | `lib/server/db/*`, `errors.ts`, `http.ts`, `request.ts`, `validate.ts`, `security-headers.ts` | Adapter PostgreSQL/PGlite, transaksi DB, pemetaan error Postgres, CSRF origin, validator Zod |
| Format & Antarmuka UI | `lib/format.ts`, `lib/params.ts`, `app/components/*` | Pemformatan tanggal Asia/Jakarta, tabel, filter, progres bar, formulir, modal konfirmasi |

---

## 1. Modul Autentikasi & Sesi (`auth`)

- **Berkas:** `lib/server/auth.ts`, `proxy.ts`, `app/api/auth/{login,logout,me}/route.ts`, `app/login/{page.tsx,LoginForm.tsx}`
- **Input:** `role` (`admin` | `siswa`), `identifier` (username atau NIS angka), `password`, header `Cookie` (`laporin_session`).
- **Proses:** Validasi bentuk input -> kueri akun pada tabel `admin` atau `siswa` -> verifikasi kata sandi dengan `scryptSync` + `timingSafeEqual` -> buat token bertanda tangan HMAC-SHA256 berumur 12 jam -> simpan pada cookie `HttpOnly; SameSite=Lax` -> pada tiap request terproteksi, verifikasi ulang pengguna pada tabel sesuai peran.
- **Output:** `SessionUser` (`id`, `nama`, `username`, `role`, `nis`, `kelas`), cookie sesi atau `clearSessionCookie`, redirect ke `/admin` atau `/siswa`, atau HTTP `401`/`403`.
- **Daftar Fungsi:** `hashPassword`, `verifyPassword`, `issueSessionToken`, `readSessionToken`, `sessionUserForToken`, `getSessionUser`, `getSessionUserFromRequest`, `requireRole`, `assertActorRole`, `signIn`, `sessionCookie`, `clearSessionCookie`, `dashboardFor`, `proxy`.

---

## 2. Modul Aspirasi, Filter, Status & Progres (`aspirasi`)

- **Berkas:** `lib/server/services/aspirasi.ts`, `app/api/aspirasi/{route.ts,saya/route.ts,[id]/route.ts,[id]/status/route.ts,[id]/feedback/route.ts}`, `app/api/progres/route.ts`
- **Input:**
  - Buat laporan (siswa): `id_kategori`, `lokasi` (1–50), `ket` (1–50).
  - Filter admin: `dari`, `sampai`, `bulan`, `nis`, `siswa`, `kategori`, `status`, `urut`, `page`, `limit`.
  - Ubah status/feedback (admin): `id_aspirasi`, `status` (`Menunggu` | `Proses` | `Selesai`), `feedback` (maks 255).
- **Proses:**
  1. `createAspirasi`: verifikasi kategori ada -> insert ke `input_aspirasi` + insert ke `aspirasi` berstatus `'Menunggu'` dalam satu transaksi (`withTransaction`).
  2. `listAspirasi` / `listAspirasiSaya`: susun kondisi `WHERE` berparameter dengan konversi batas waktu `Asia/Jakarta`, paksa filter `i.nis = actor.nis` jika peran `siswa`, hitung total + paginasi `LIMIT/OFFSET`.
  3. `updateStatus` & `updateFeedback`: kunci baris `FOR UPDATE`, tegakkan alur sekuensial `Menunggu → Proses → Selesai` dan wajib `feedback` saat `Selesai`.
  4. `getProgres` & `getStatistikAdmin`: agregasi SQL tunggal `COUNT(*) FILTER (...)` untuk menghitung `total`, `menunggu`, `proses`, `selesai`, dan `persen`.
- **Output:** `AspirasiRow`, `AspirasiList` terpaginasi, atau `ProgresAspirasi`.
- **Daftar Fungsi:** `listAspirasi`, `listAspirasiSaya`, `getAspirasi`, `createAspirasi`, `updateStatus`, `updateFeedback`, `getProgres`, `getStatistikAdmin`, `buildFilter`, `hitungStatus`, `mapRow`.

---

## 3. Modul Kategori Sarana (`kategori`) & Daftar Siswa (`siswa`)

- **Berkas:** `lib/server/services/kategori.ts`, `lib/server/services/siswa.ts`, `app/api/kategori/*`, `app/api/siswa/route.ts`
- **Input:** `ket_kategori` (1–30 char), `q` pencarian, `page`, `limit`, `id_kategori`.
- **Proses:**
  - `listKategori` mengembalikan seluruh kategori beserta jumlah laporan yang memakainya (bisa dibaca `admin` dan `siswa`).
  - `createKategori`, `updateKategori`, `deleteKategori` khusus `admin`; menolak nama duplikat (`409 DUPLIKAT`) dan kategori terpakai (`409 MASIH_DIPAKAI`).
  - `listSiswa` khusus `admin` untuk menyaring siswa berdasar NIS atau nama.
- **Output:** `{ items: KategoriRow[], pagination }` atau `{ items: SiswaRingkas[], pagination }`.
- **Daftar Fungsi:** `listKategori`, `createKategori`, `updateKategori`, `deleteKategori`, `listSiswa`.

---

## 4. Modul Infrastruktur Server, Database, HTTP & Format

- **Berkas:** `lib/server/db/{index.ts,pg.ts,pglite.ts,types.ts}`, `lib/server/{errors.ts,http.ts,request.ts,validate.ts,security-headers.ts}`, `lib/{format.ts,params.ts}`
- **Input:** Kueri SQL berparameter, objek `Request` HTTP, error PostgreSQL, nilai tanggal/angka.
- **Proses:** Menyediakan adapter pool `pg` (PostgreSQL/Neon) atau `PGlite` (lokal/test), membungkus handler API (`route`), memvalidasi `Origin` & `Sec-Fetch-Site`, memvalidasi tanggal kalender nyata (`dateString`, `monthString`), memetakan error Postgres (`23505`, `23503`, `23514`, `23502`), serta menyisipkan header keamanan (`CSP`, `X-Frame-Options`, `nosniff`, HSTS di produksi).
- **Output:** `DbQueryResult<T>`, `Response` JSON terstandar, dan string tanggal/persentase terformat `id-ID`.
- **Daftar Fungsi:** `query`, `withTransaction`, `setDatabaseForTests`, `AppError`, `mapDbError`, `route`, `jsonError`, `assertSameOrigin`, `readJson`, `parseId`, `pageParams`, `parseInput`, `dateString`, `monthString`, `securityHeaders`, `formatDateTime`, `todayJakarta`, `compact`, `firstParam`, `pageNumber`.
