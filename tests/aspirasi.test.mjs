import { ambilAdmin, ambilSiswa, assert, buatDatabase, check, hitung, rejects, summary } from "./helpers.mjs";
import { createAspirasi, listAspirasi, listAspirasiSaya } from "../lib/server/services/aspirasi.ts";
import { listKategori } from "../lib/server/services/kategori.ts";

const env = await buatDatabase();
console.log(`Database uji: ${env.mode}`);

try {
  const admin = await ambilAdmin(env.db);
  const citra = await ambilSiswa(env.db, 1003);
  const kategoriList = await listKategori(citra);
  const idKategori = kategoriList.items[0].id_kategori;

  await check("submit aspirasi membuat input_aspirasi + aspirasi Menunggu dalam satu transaksi", async () => {
    const awalInput = await hitung(env.db, "select count(*)::int as n from input_aspirasi");
    const awalAspirasi = await hitung(env.db, "select count(*)::int as n from aspirasi");

    const baru = await createAspirasi(citra, {
      id_kategori: idKategori,
      lokasi: "Lab TKJ 2",
      ket: "Lampu utama berkedip",
    });

    assert.equal(baru.nis, 1003);
    assert.equal(baru.status, "Menunggu");
    assert.equal(baru.feedback, null);
    assert.equal(await hitung(env.db, "select count(*)::int as n from input_aspirasi"), awalInput + 1);
    assert.equal(await hitung(env.db, "select count(*)::int as n from aspirasi"), awalAspirasi + 1);

    const daftarAdmin = await listAspirasi(admin, { nis: 1003 });
    assert.equal(daftarAdmin.items[0].id_aspirasi, baru.id_aspirasi);
  });

  await rejects(
    "validasi menolak lokasi/keterangan kosong atau lebih dari 50 karakter",
    async () => {
      await assert.rejects(
        () => createAspirasi(citra, { id_kategori: idKategori, lokasi: "   ", ket: "Rusak" }),
        { status: 400, code: "VALIDASI" },
      );
      await assert.rejects(
        () => createAspirasi(citra, { id_kategori: idKategori, lokasi: "Ruang 1", ket: "a".repeat(51) }),
        { status: 400, code: "VALIDASI" },
      );
      await createAspirasi(citra, { id_kategori: idKategori, lokasi: "b".repeat(51), ket: "Rusak" });
    },
    (err) => err.status === 400 && err.code === "VALIDASI",
  );

  await check("aspirasi gagal karena kategori tidak ada tidak meninggalkan baris yatim", async () => {
    const sebelumInput = await hitung(env.db, "select count(*)::int as n from input_aspirasi");
    const sebelumAspirasi = await hitung(env.db, "select count(*)::int as n from aspirasi");

    await assert.rejects(
      () => createAspirasi(citra, { id_kategori: 999999, lokasi: "Gudang", ket: "Pintu rusak" }),
      (err) => err.status === 404 && err.code === "KATEGORI_TIDAK_ADA",
    );

    assert.equal(await hitung(env.db, "select count(*)::int as n from input_aspirasi"), sebelumInput);
    assert.equal(await hitung(env.db, "select count(*)::int as n from aspirasi"), sebelumAspirasi);
  });

  await check("siswa dapat mengirim lebih dari satu aspirasi dan terurut terbaru di histori", async () => {
    const satu = await createAspirasi(citra, { id_kategori: idKategori, lokasi: "Kelas XII TKJ 1", ket: "Stopkontak longgar" });
    const dua = await createAspirasi(citra, { id_kategori: idKategori, lokasi: "Koridor Barat", ket: "Keran taman bocor" });
    const histori = await listAspirasiSaya(citra, {});
    assert.ok(histori.items.length >= 3);
    assert.equal(histori.items[0].id_aspirasi, dua.id_aspirasi);
    assert.equal(histori.items[1].id_aspirasi, satu.id_aspirasi);
  });

  summary("Form & transaksi aspirasi siswa");
} finally {
  await env.close();
}
