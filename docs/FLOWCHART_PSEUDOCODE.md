# Flowchart & Pseudocode — Laporin

Dokumen ini memenuhi **Langkah kerja 2b SPK P3**: diagram program (flowchart) dan pseudocode untuk tiga alur inti aplikasi.

---

## 1. Alur Login & Otorisasi Peran

```mermaid
flowchart TD
    A([Mulai: Buka /login]) --> B[Pilih Peran: Siswa atau Admin]
    B --> C[Input NIS/Username dan Kata Sandi]
    C --> D{Validasi Format & Same-Origin}
    D -->|Gagal| E[Tampilkan Error 400/403] --> C
    D -->|Lolos| F{Cek Akun & Hash Scrypt di DB}
    F -->|Tidak Cocok| G[Kembalikan 401 Kredensial Salah] --> C
    F -->|Cocok| H[Terbitkan Cookie HttpOnly HMAC-SHA256]
    H --> I{Peran Pengguna?}
    I -->|siswa| J([Redirect ke /siswa])
    I -->|admin| K([Redirect ke /admin])
```

```text
PROSEDUR Login(role, identifier, password)
  VALIDASI role IN ('admin', 'siswa')
  IF role = 'admin' THEN
    row <- QUERY("SELECT id_admin, username, password FROM admin WHERE lower(username) = lower($1)", [identifier])
  ELSE
    IF identifier BUKAN digit THEN THROW 401 INVALID_CREDENTIALS
    row <- QUERY("SELECT nis, nama, kelas, password FROM siswa WHERE nis = $1", [Number(identifier)])
  END IF

  IF row = NULL OR NOT verifyPassword(password, row.password) THEN
    THROW 401 INVALID_CREDENTIALS
  END IF

  token <- issueSessionToken({ id, role, exp: now + 12 jam })
  SET COOKIE laporin_session = token (HttpOnly, SameSite=Lax, Secure di prod)
  RETURN { user }
END PROSEDUR
```

---

## 2. Alur Pengiriman Form Aspirasi (Siswa)

```mermaid
flowchart TD
    A([Siswa buka /siswa/aspirasi]) --> B[Pilih Kategori, isi Lokasi & Keterangan]
    B --> C{Validasi Client + Server: wajib isi, maks 50 char}
    C -->|Gagal| D[Tampilkan pesan validasi] --> B
    C -->|Lolos| E[BEGIN TRANSACTION]
    E --> F{Kategori ada di tabel kategori?}
    F -->|Tidak| G[ROLLBACK -> 404 Kategori Tidak Ada]
    F -->|Ya| H[INSERT ke input_aspirasi RETURNING id_pelaporan]
    H --> I[INSERT ke aspirasi status='Menunggu']
    I --> J[COMMIT -> Tampilkan ID Aspirasi]
```

```text
FUNGSI createAspirasi(actor, input)
  ASSERT actor.role = 'siswa' AND actor.nis != NULL
  data <- VALIDASI(id_kategori > 0, lokasi 1..50 char, ket 1..50 char)

  WITH_TRANSACTION(tx):
    IF NOT EXISTS("SELECT 1 FROM kategori WHERE id_kategori = $1", [data.id_kategori]) THEN
      THROW 404 KATEGORI_TIDAK_ADA   // otomatis ROLLBACK
    END IF

    pelaporan <- tx.QUERY(
      "INSERT INTO input_aspirasi (nis, id_kategori, lokasi, ket) VALUES ($1,$2,$3,$4) RETURNING id_pelaporan",
      [actor.nis, data.id_kategori, data.lokasi, data.ket]
    )
    aspirasi <- tx.QUERY(
      "INSERT INTO aspirasi (id_pelaporan, status, id_kategori) VALUES ($1, 'Menunggu', $2) RETURNING id_aspirasi",
      [pelaporan.id_pelaporan, data.id_kategori]
    )
    RETURN getAspirasiRow(tx, aspirasi.id_aspirasi)
END FUNGSI
```

---

## 3. Alur Filter, Ubah Status, & Umpan Balik (Admin)

```mermaid
flowchart TD
    A([Admin buka /admin atau /admin/histori]) --> B[Isi Filter: Tanggal / Bulan / Siswa / Kategori / Status]
    B --> C{Tanggal Kalender Valid & dari <= sampai?}
    C -->|Tidak| D[Tampilkan Error Filter 400] --> B
    C -->|Ya| E[Query Berparameter + Index + LIMIT/OFFSET]
    E --> F[Admin pilih Tindak Lanjut -> /admin/aspirasi/id]
    F --> G[Pilih Status Berikutnya & Isi Feedback]
    G --> H{Transisi Valid? Menunggu->Proses->Selesai}
    H -->|Melompat / Mundur| I[Tolak 409 URUTAN_STATUS] --> G
    H -->|Valid| J{Status = Selesai & Feedback Kosong?}
    J -->|Ya| K[Tolak 400 FEEDBACK_WAJIB] --> G
    J -->|Tidak| L[UPDATE aspirasi SET status, feedback, updated_at=now]
    L --> M([Terlihat di halaman Siswa])
```

```text
FUNGSI updateStatus(actor, id_aspirasi, status_baru, feedback)
  ASSERT actor.role = 'admin'
  WITH_TRANSACTION(tx):
    curr <- tx.QUERY("SELECT status, feedback FROM aspirasi WHERE id_aspirasi = $1 FOR UPDATE", [id_aspirasi])
    IF curr = NULL THEN THROW 404 TIDAK_DITEMUKAN

    ALLOWED <- {
      'Menunggu': ['Menunggu', 'Proses'],
      'Proses':   ['Proses', 'Selesai'],
      'Selesai':  ['Selesai']
    }
    IF status_baru NOT IN ALLOWED[curr.status] THEN
      THROW 409 URUTAN_STATUS
    END IF

    final_feedback <- IF feedback didefinisikan THEN trim(feedback) ELSE curr.feedback
    IF status_baru = 'Selesai' AND isEmpty(final_feedback) THEN
      THROW 400 FEEDBACK_WAJIB
    END IF

    tx.QUERY("UPDATE aspirasi SET status=$1, feedback=$2, updated_at=NOW() WHERE id_aspirasi=$3",
             [status_baru, final_feedback, id_aspirasi])
    RETURN getAspirasiRow(tx, id_aspirasi)
END FUNGSI
```
