-- P3 Laporin — data contoh (DEMO, bukan ketentuan soal)
-- Idempoten: aman dijalankan berulang; tidak menggandakan baris.
-- Kata sandi tersimpan sebagai hash scrypt, bukan plaintext.

-- Admin contoh: username admin / Admin#2026
insert into admin (username, password)
values ('admin', 'scrypt$fb2f7ffc84c44e40$2caf505029f93aeb1280ce6f57ca567f37c1c4d75777fe7202cf61b3b59b7174')
on conflict (username) do nothing;

-- Siswa contoh: NIS 1001/1002/1003, kata sandi Siswa#2026
insert into siswa (nis, nama, kelas, password)
values
  (1001, 'Alya Putri', 'XII RPL 1', 'scrypt$cb75abe82b86f75b$50f72932770029eed6f3ce50985d3ec7ab140a156e7437971fe8efdfe0e494ce'),
  (1002, 'Bagas Pratama', 'XII RPL 2', 'scrypt$c7e7827e9bcbd623$a104a5c8608a5b7c6d1574acbc2c967fc2d4546b66535eff22f2a60f2c4e5143'),
  (1003, 'Citra Lestari', 'XII TKJ 1', 'scrypt$186ee361593cdace$0a06dd81a0975df30a3d447652ea35cd2889020e6efc8ccae5a805d876407e03')
on conflict (nis) do nothing;

-- Kategori contoh sesuai daftar spec.
insert into kategori (ket_kategori)
values ('Ruang Kelas'), ('Toilet'), ('Proyektor'), ('Kursi/Meja'), ('Lainnya')
on conflict (ket_kategori) do nothing;

-- Tiga aspirasi contoh dengan status berbeda.
insert into input_aspirasi (nis, id_kategori, lokasi, ket, created_at)
select s.nis, k.id_kategori, 'Toilet lantai 2', 'Air keran mati sejak kemarin', now() - interval '3 days'
from siswa s, kategori k
where s.nis = 1001 and k.ket_kategori = 'Toilet'
  and not exists (
    select 1 from input_aspirasi i where i.nis = 1001 and i.ket = 'Air keran mati sejak kemarin'
  );

insert into aspirasi (id_pelaporan, status, id_kategori, feedback, updated_at)
select i.id_pelaporan, 'Menunggu', i.id_kategori, null, i.created_at
from input_aspirasi i
where i.nis = 1001 and i.ket = 'Air keran mati sejak kemarin'
  and not exists (select 1 from aspirasi a where a.id_pelaporan = i.id_pelaporan);

insert into input_aspirasi (nis, id_kategori, lokasi, ket, created_at)
select s.nis, k.id_kategori, 'Ruang 12B', 'Proyektor tidak menyala', now() - interval '2 days'
from siswa s, kategori k
where s.nis = 1002 and k.ket_kategori = 'Proyektor'
  and not exists (
    select 1 from input_aspirasi i where i.nis = 1002 and i.ket = 'Proyektor tidak menyala'
  );

insert into aspirasi (id_pelaporan, status, id_kategori, feedback, updated_at)
select i.id_pelaporan, 'Proses', i.id_kategori, 'Sudah dijadwalkan teknisi minggu ini.', now() - interval '1 day'
from input_aspirasi i
where i.nis = 1002 and i.ket = 'Proyektor tidak menyala'
  and not exists (select 1 from aspirasi a where a.id_pelaporan = i.id_pelaporan);

insert into input_aspirasi (nis, id_kategori, lokasi, ket, created_at)
select s.nis, k.id_kategori, 'Ruang 10A', 'Kursi patah di baris belakang', now() - interval '1 day'
from siswa s, kategori k
where s.nis = 1001 and k.ket_kategori = 'Kursi/Meja'
  and not exists (
    select 1 from input_aspirasi i where i.nis = 1001 and i.ket = 'Kursi patah di baris belakang'
  );

insert into aspirasi (id_pelaporan, status, id_kategori, feedback, updated_at)
select i.id_pelaporan, 'Selesai', i.id_kategori, 'Kursi sudah diganti dengan unit baru.', now()
from input_aspirasi i
where i.nis = 1001 and i.ket = 'Kursi patah di baris belakang'
  and not exists (select 1 from aspirasi a where a.id_pelaporan = i.id_pelaporan);
