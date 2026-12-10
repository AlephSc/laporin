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

---

## 5. Modul Komponen Antarmuka (`app/components`)

Komponen di bawah ini adalah lapisan tampilan di sisi klien. Semuanya tetap memakai API server sebagai sumber kebenaran; data awal dikirim Server Component sebagai prop, lalu aksi memakai `fetch` + `router.refresh()`.

### 5.1 `AppShell`, `SidebarNav`, `RoleGuard`, `LogoutButton`, `PageHeader`, `SummaryCards`

- **Input:** `children`, `session` (`SessionUser`), daftar menu sesuai peran, `title`/`description` halaman, daftar kartu ringkasan.
- **Proses:** Menyusun kerangka dua kolom (rail navigasi + konten), menandai menu aktif berdasarkan `usePathname()` (halaman detail seperti `/siswa/aspirasi/[id]` tidak menyalakan menu "Ajukan Aspirasi"), menjaga tautan hanya untuk peran yang sah, dan menyediakan tombol keluar dengan `aria-label="Keluar"` serta target sentuh 44 px.
- **Output:** Kerangka halaman responsif, navigasi per peran, kartu ringkasan, dan aksi logout (POST `/api/auth/logout` lalu `router.replace("/login")`).
- **Fungsi/komponen:** `AppShell`, `SidebarNav`, `RoleGuard`, `LogoutButton`, `PageHeader`, `SummaryCards`.

### 5.2 `AspirasiForm`

- **Input:** `kategori: KategoriRow[]`; isian `id_kategori`, `lokasi` (maks 50), `ket` (maks 50).
- **Proses:** Validasi klien (wajib isi, batas 50 karakter dengan penghitung karakter `aria-live`), POST `/api/aspirasi` dengan header `Origin`, menampilkan error dari server, lalu mengosongkan formulir dan menampilkan tautan ke histori saat berhasil.
- **Output:** `AspirasiRow` baru di layar sukses, pesan `Alert` error/sukses, status `busy` pada tombol kirim.
- **Fungsi:** `kirim`, `handleLokasi`, `handleKet`.

### 5.3 `AdminFilters`

- **Input:** `values` filter aktif (`dari`, `sampai`, `bulan`, `siswa`, `kategori`, `status`, `limit`), `kategori`, `basePath`.
- **Proses:** Merender form `method="get"` berisi empat filter wajib (tanggal, bulan, siswa, kategori) plus status; tanpa `min`/`max` statis agar rentang tetap bisa diubah dan validasi diserahkan ke server (tanggal kalender nyata); menyediakan tautan "Bulan ini" dan tombol Reset.
- **Output:** URL query baru yang diterapkan server, tanpa menyimpan state di klien.
- **Fungsi:** komponen `AdminFilters`, `FilterValues`.

### 5.4 `StatusForm`

- **Input:** `aspirasi` (`id_aspirasi`, `status`, `feedback`).
- **Proses:** Menentukan status berikutnya (`Menunggu → Proses → Selesai`) dan menyediakan opsi "tetap status saat ini" untuk menyimpan umpan balik saja; menyinkronkan state lewat `useEffect` bila prop berubah setelah `router.refresh()`; mewajibkan `feedback` saat memilih `Selesai` dan membatasi 255 karakter; PATCH `/api/aspirasi/[id]/status`.
- **Output:** Status dan umpan balik terbaru di layar, pesan sukses/gagal, state `busy`.
- **Fungsi:** `simpan`, `NEXT`, `HINT`.

### 5.5 `CrudManager`, `DataTable`, `ModalKonfirmasiHapus`, `Pagination`

- **Input:** `CrudManager`: `endpoint`, `items`, `columns`, `fields`, `idKey`, label aksi, dan teks empty state. `DataTable`: `columns`, `rows`, `getKey`, `caption`, `minWidth`. `ModalKonfirmasiHapus`: `open`, `label`, `busy`, `onCancel`, `onConfirm`. `Pagination`: `page`, `totalPages`, `total`, `limit`, `basePath`, `params`.
- **Proses:** `CrudManager` membuka modal tambah/ubah, memvalidasi `maxLength`/`required` di klien, mengirim POST/PATCH/DELETE, menutup modal dengan `Escape`, dan memakai `alertdialog` untuk konfirmasi hapus. `DataTable` merender tabel yang bisa digulir horizontal dengan empty state. `Pagination` membangun tautan halaman yang mempertahankan filter.
- **Output:** Tabel data terbaru, modal form/konfirmasi, tautan halaman, dan pesan hasil aksi.
- **Fungsi/komponen:** `CrudManager`, `nilaiAwal`, `DataTable`, `ModalKonfirmasiHapus`, `Pagination`, `href`.

### 5.6 `ProgresPanel`, `Alert`, `Badges`

- **Input:** `progres: ProgresAspirasi`; pesan dan varian `Alert`; `status` aspirasi.
- **Proses:** `ProgresPanel` menghitung persentase per status dan menampilkan `role="progressbar"` dengan label aksesibel; `Badges` memetakan status ke warna/label; `Alert` menampilkan notifikasi dengan `role` yang sesuai.
- **Output:** Ringkasan progres siswa, badge status, dan pesan notifikasi.
- **Fungsi/komponen:** `ProgresPanel`, `Alert`, `BadgeStatus`, `ROWS`.

---

## Ringkasan Alur Data

```mermaid
flowchart LR
  A[Server Component] -->|props awal| B[Komponen klien]
  B -->|fetch + Origin| C[API Route]
  C -->|validasi Zod + otorisasi| D[Service]
  D -->|SQL berparameter| E[(PostgreSQL/PGlite)]
  E --> D --> C -->|JSON| B
  B -->|router.refresh| A
```

---

## Catatan Operasional: Reset Kata Sandi & Revokasi Sesi

Laporin belum punya fitur ganti sandi di aplikasi, jadi reset dilakukan manual di database. Token sesi bersifat stateless (12 jam) dan divalidasi terhadap kolom `session_version`; karena itu setiap reset wajib menaikkan `session_version` agar token lama langsung gugur.

1. Buat hash scrypt baru dari dalam folder aplikasi (jangan simpan kata sandi asli):

```bash
node --import tsx -e "import('./lib/server/auth.ts').then(m => console.log(m.hashPassword('SandiBaru#1')))"
```

2. Jalankan SQL dengan hash dari langkah 1:

```sql
-- Admin
update admin
   set password = '<hash_scrypt>',
       session_version = session_version + 1
 where username = 'admin';

-- Siswa (contoh NIS 1001)
update siswa
   set password = '<hash_scrypt>',
       session_version = session_version + 1
 where nis = 1001;
```

Kenaikan `session_version` membuat semua token lama akun tersebut ditolak pada request berikutnya, meskipun belum kedaluwarsa. Logout biasa juga menaikkan versi ini, sehingga token yang sempat disalin tidak bisa dipakai ulang.
