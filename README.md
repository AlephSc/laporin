# Laporin — Aplikasi Pengaduan Sarana Sekolah

Aplikasi web **Pengaduan Sarana Sekolah** untuk memenuhi **UKK SMK RPL 2025/2026 — Paket 3 (SPK P3-25/26, KM25.4.1.1)**. Siswa dapat mengirim aspirasi sarana rusak dan memantau progres serta umpan balik; Admin dapat menyaring laporan, mengubah status penyelesaian (`Menunggu → Proses → Selesai`), memberi umpan balik, dan mengelola kategori.

## Stack Teknologi

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Database:** PostgreSQL (`pg`) untuk produksi/lokal, dengan fallback `@electric-sql/pglite` untuk pengembangan lokal tanpa server DB
- **Validasi & Keamanan:** Zod, cookie sesi `HttpOnly` bertanda tangan HMAC-SHA256, hash kata sandi `scrypt`, header CSP & `X-Frame-Options: DENY`

## Struktur Rute

| Rute | Peran | Fungsi |
|---|---|---|
| `/login` | Publik | Login Siswa (NIS) atau Admin (username) |
| `/siswa` | Siswa | Beranda + progres perbaikan + 5 laporan terbaru |
| `/siswa/aspirasi` | Siswa | Halaman Form Aspirasi Siswa |
| `/siswa/histori` | Siswa | Daftar histori aspirasi pribadi terpaginasi |
| `/siswa/aspirasi/[id]` | Siswa | Detail aspirasi, tahapan status, dan umpan balik admin |
| `/admin` | Admin | Daftar aspirasi + filter tanggal, bulan, siswa, kategori, status |
| `/admin/aspirasi/[id]` | Admin | Tindak lanjut status & pengisian umpan balik |
| `/admin/histori` | Admin | Riwayat aspirasi terurut pembaruan terakhir |
| `/admin/kategori` | Admin | CRUD kategori sarana |

## Perintah Penting

```bash
npm install
cp .env.example .env      # isi DATABASE_URL & AUTH_SECRET

npm run db:self-check     # 12 pemeriksaan skema, seed idempoten, hash, FK, constraint
npm run test              # 6 suite pengujian otomatis
npm run check             # db:self-check + test + tsc --noEmit
npm run lint              # ESLint
npm run build             # build produksi Next.js
npm run start             # jalankan server produksi
```

## Akun Contoh (`db/seed.sql` — Data Demo)

> Gunakan hanya untuk pengujian lokal; jangan dipakai di lingkungan publik.

- **Admin:** username `admin`, sandi `Admin#2026`
- **Siswa:** NIS `1001` / `1002` / `1003`, sandi `Siswa#2026`

## Dokumentasi Lengkap

- [PRD & Penyesuaian Gambar Kerja](docs/PRD.md)
- [ERD & Struktur Tabel](docs/ERD.md)
- [Flowchart & Pseudocode](docs/FLOWCHART_PSEUDOCODE.md)
- [Dokumentasi Modul Program](docs/MODUL.md)
- [Manual Instalasi & Penggunaan](docs/MANUAL.md)
- [Evaluasi, Debugging & Bukti Pengujian](docs/EVALUASI_DEBUGGING.md)

## Produksi (Vercel + Neon, auto-sync dari GitHub)

| Paket | URL produksi | Cadangan | Project Vercel | Database |
|---|---|---|---|---|
| laporin | https://laporin.leptopia.web.id | https://laporin-omega.vercel.app | `laporin` | Neon PostgreSQL |

- Repo: https://github.com/AlephSc/laporin dengan project Vercel terhubung lewat Git integration, sehingga **setiap push ke `main` otomatis build & deploy**.
- Environment variable produksi: `DATABASE_URL` (Neon) dan `AUTH_SECRET` (minimal 32 karakter).
- DNS: CNAME `laporin` → `cname.vercel-dns.com` pada zona Cloudflare `leptopia.web.id`.
