-- P3 Laporin — skema PostgreSQL
-- Selaras "Gambar Kerja" SPK P3: Admin, Siswa, Kategori, Input Aspirasi, Aspirasi.
-- Idempoten: aman dijalankan berulang dengan psql -f db/schema.sql.
-- Waktu memakai timestamptz agar filter tanggal/bulan Asia/Jakarta tidak bergeser.

create table if not exists admin (
  id_admin   serial primary key,                 -- id tambahan (gambar tidak punya PK eksplisit)
  username   varchar(50) not null unique,         -- Username
  password   varchar(100) not null,               -- hash scrypt, bukan plaintext
  session_version integer not null default 0      -- dinaikkan untuk mencabut sesi
);

create table if not exists siswa (
  nis        integer primary key,                 -- nis(int,10) / bold pada gambar
  kelas      varchar(10) not null,                -- kelas(varchar,10)
  nama       varchar(50) not null,                -- [Tambahan] kebutuhan histori & login
  password   varchar(100) not null,               -- [Tambahan] login siswa (hash scrypt)
  session_version integer not null default 0      -- dinaikkan untuk mencabut sesi
);
-- Migrasi idempoten untuk database lama.
alter table admin add column if not exists session_version integer not null default 0;
alter table siswa add column if not exists session_version integer not null default 0;

create table if not exists kategori (
  id_kategori    serial primary key,              -- Id_kategori(int,5)
  ket_kategori   varchar(30) not null unique      -- ket_kategori(varchar,30)
);

create table if not exists input_aspirasi (
  id_pelaporan  serial primary key,               -- Id_pelaporan(int,5), bold
  nis           integer not null references siswa(nis) on delete restrict,
  id_kategori   integer not null references kategori(id_kategori) on delete restrict,
  lokasi        varchar(50) not null,             -- lokasi(varchar,50)
  ket           varchar(50) not null,             -- ket(varchar,50)
  created_at    timestamptz not null default now() -- [Tambahan] dasar filter tanggal
);

create table if not exists aspirasi (
  id_aspirasi   serial primary key,               -- id_aspirasi(int,5), bold
  id_pelaporan  integer not null unique
                references input_aspirasi(id_pelaporan) on delete restrict, -- [Tambahan] penghubung
  status        text not null default 'Menunggu'
                check (status in ('Menunggu', 'Proses', 'Selesai')),
  id_kategori   integer not null references kategori(id_kategori) on delete restrict,
  feedback      varchar(255),                     -- gambar: feedback(int,5) -> varchar(255)
  updated_at    timestamptz not null default now(), -- [Tambahan] jejak perubahan status
  constraint aspirasi_selesai_feedback
    check (status <> 'Selesai' or (feedback is not null and length(btrim(feedback)) > 0))
);

-- Index kolom filter dan urutan daftar (spec butuh nis, id_kategori, created_at, status).
create index if not exists idx_input_nis       on input_aspirasi(nis);
create index if not exists idx_input_kategori  on input_aspirasi(id_kategori);
create index if not exists idx_input_created   on input_aspirasi(created_at desc);
create index if not exists idx_asp_status      on aspirasi(status);
create index if not exists idx_asp_kategori    on aspirasi(id_kategori);
create index if not exists idx_asp_updated     on aspirasi(updated_at desc);
