import { ambilAdmin, ambilSiswa, assert, buatDatabase, check, rejects, summary } from "./helpers.mjs";
import {
  createAspirasi,
  getAspirasi,
  getProgres,
  getStatistikAdmin,
  listAspirasi,
  listAspirasiSaya,
} from "../lib/server/services/aspirasi.ts";
import { listSiswa } from "../lib/server/services/siswa.ts";

const env = await buatDatabase();
console.log(`Database uji: ${env.mode}`);

try {
  const admin = await ambilAdmin(env.db);
  const alya = await ambilSiswa(env.db, 1001);
  const bagas = await ambilSiswa(env.db, 1002);

  await check("listAspirasiSaya siswa hanya mengembalikan laporan miliknya sendiri", async () => {
    const milikAlya = await listAspirasiSaya(alya, { nis: 1002 });
    assert.ok(milikAlya.items.length >= 2);
    assert.ok(milikAlya.items.every((item) => item.nis === 1001));

    const milikBagas = await listAspirasiSaya(bagas, {});
    assert.equal(milikBagas.items.length, 1);
    assert.equal(milikBagas.items[0].nis, 1002);
  });

  await rejects(
    "siswa lain tidak dapat membuka detail aspirasi bukan miliknya",
    async () => {
      const milikAlya = await listAspirasiSaya(alya, {});
      await getAspirasi(bagas, milikAlya.items[0].id_aspirasi);
    },
    (err) => err.status === 404 && err.code === "TIDAK_DITEMUKAN",
  );

  await rejects(
    "siswa ditolak membaca listAspirasi keseluruhan, statistik admin, dan daftar siswa",
    async () => {
      await assert.rejects(() => listAspirasi(alya, {}), { status: 403 });
      await assert.rejects(() => getStatistikAdmin(alya), { status: 403 });
      await listSiswa(alya, {});
    },
    (err) => err.status === 403 && err.code === "FORBIDDEN",
  );

  await rejects(
    "admin ditolak mengirim form aspirasi atau membaca endpoint progres siswa",
    async () => {
      await assert.rejects(() => getProgres(admin), { status: 403 });
      await createAspirasi(admin, { id_kategori: 1, lokasi: "Lab", ket: "Tes admin" });
    },
    (err) => err.status === 403 && err.code === "FORBIDDEN",
  );

  await check("filter admin per siswa tidak membocorkan aspirasi siswa lain", async () => {
    const res = await listAspirasi(admin, { nis: 1001 });
    assert.ok(res.items.length >= 2);
    assert.ok(res.items.every((item) => item.nis === 1001));
  });

  summary("Isolasi data siswa & otorisasi peran");
} finally {
  await env.close();
}
