import { ambilAdmin, assert, buatDatabase, check, rejects, summary } from "./helpers.mjs";
import { listAspirasi } from "../lib/server/services/aspirasi.ts";
import { listKategori } from "../lib/server/services/kategori.ts";

const env = await buatDatabase();
console.log(`Database uji: ${env.mode}`);

try {
  const admin = await ambilAdmin(env.db);
  const kat = (await listKategori(admin)).items;
  const katToilet = kat.find((k) => k.ket_kategori === "Toilet");
  const katProyektor = kat.find((k) => k.ket_kategori === "Proyektor");

  const dToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const dMonth = dToday.slice(0, 7);

  // Set tanggal terukur pada baris seed agar uji tanggal/bulan deterministik lintas hari.
  await env.db.query(
    `update input_aspirasi set created_at = '2026-02-15T10:00:00+07:00' where ket = 'Air keran mati sejak kemarin'`,
  );
  await env.db.query(
    `update input_aspirasi set created_at = '2026-03-01T23:30:00+07:00' where ket = 'Proyektor tidak menyala'`,
  );
  await env.db.query(
    `update input_aspirasi set created_at = $1::timestamptz where ket = 'Kursi patah di baris belakang'`,
    [`${dToday}T09:00:00+07:00`],
  );

  await check("filter admin per tanggal (Asia/Jakarta) mengembalikan laporan pada rentang tepat", async () => {
    const res = await listAspirasi(admin, { dari: "2026-03-01", sampai: "2026-03-01" });
    assert.equal(res.items.length, 1);
    assert.equal(res.items[0].ket, "Proyektor tidak menyala");

    const hariIni = await listAspirasi(admin, { dari: dToday, sampai: dToday });
    assert.equal(hariIni.items.length, 1);
    assert.equal(hariIni.items[0].ket, "Kursi patah di baris belakang");
  });

  await check("filter admin per bulan bekerja untuk bulan kabisat maupun bulan berjalan", async () => {
    const feb = await listAspirasi(admin, { bulan: "2026-02" });
    assert.equal(feb.items.length, 1);
    assert.equal(feb.items[0].ket, "Air keran mati sejak kemarin");

    const nowMonth = await listAspirasi(admin, { bulan: dMonth });
    assert.ok(nowMonth.items.some((item) => item.ket === "Kursi patah di baris belakang"));
  });

  await check("filter admin per siswa, per kategori, dan kombinasi + paginasi", async () => {
    const bySiswaNama = await listAspirasi(admin, { siswa: "bagas" });
    assert.equal(bySiswaNama.items.length, 1);
    assert.equal(bySiswaNama.items[0].nis, 1002);

    const byKategori = await listAspirasi(admin, { kategori: katToilet.id_kategori });
    assert.equal(byKategori.items.length, 1);
    assert.equal(byKategori.items[0].ket_kategori, "Toilet");

    const combo = await listAspirasi(admin, {
      kategori: katProyektor.id_kategori,
      status: "Proses",
      limit: 1,
      page: 1,
    });
    assert.equal(combo.items.length, 1);
    assert.equal(combo.pagination.limit, 1);
  });

  await rejects(
    "filter menolak tanggal kalender palsu (2026-02-31) dan rentang terbalik",
    async () => {
      await assert.rejects(() => listAspirasi(admin, { dari: "2026-02-31" }), { status: 400, code: "VALIDASI" });
      await assert.rejects(() => listAspirasi(admin, { bulan: "2026-13" }), { status: 400, code: "VALIDASI" });
      await listAspirasi(admin, { dari: "2026-05-10", sampai: "2026-05-01" });
    },
    (err) => err.status === 400 && err.code === "RENTANG_TIDAK_VALID",
  );

  summary("Filter admin (tanggal, bulan, siswa, kategori, status)");
} finally {
  await env.close();
}
