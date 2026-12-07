import { ambilAdmin, ambilSiswa, assert, buatDatabase, check, rejects, summary } from "./helpers.mjs";
import { createKategori, deleteKategori, listKategori, updateKategori } from "../lib/server/services/kategori.ts";

const env = await buatDatabase();
console.log(`Database uji: ${env.mode}`);

try {
  const admin = await ambilAdmin(env.db);
  const siswa = await ambilSiswa(env.db, 1001);

  await check("admin dan siswa dapat membaca daftar kategori beserta jumlah pemakaian", async () => {
    const listAdmin = await listKategori(admin);
    const listSiswa = await listKategori(siswa);
    assert.equal(listAdmin.items.length, 5);
    assert.equal(listSiswa.items.length, 5);
    const toilet = listAdmin.items.find((k) => k.ket_kategori === "Toilet");
    assert.equal(toilet?.jumlah, 1);
  });

  await rejects(
    "siswa ditolak membuat, mengubah, atau menghapus kategori",
    async () => {
      await assert.rejects(() => createKategori(siswa, { ket_kategori: "Kantin" }), { status: 403 });
      await assert.rejects(() => updateKategori(siswa, 1, { ket_kategori: "Ubah" }), { status: 403 });
      await deleteKategori(siswa, 1);
    },
    (err) => err.status === 403 && err.code === "FORBIDDEN",
  );

  await check("admin dapat tambah, ubah, dan hapus kategori yang belum dipakai", async () => {
    const created = await createKategori(admin, { ket_kategori: "Papan Tulis" });
    assert.equal(created.ket_kategori, "Papan Tulis");

    const updated = await updateKategori(admin, created.id_kategori, { ket_kategori: "Whiteboard" });
    assert.equal(updated.ket_kategori, "Whiteboard");

    const deleted = await deleteKategori(admin, created.id_kategori);
    assert.equal(deleted.id_kategori, created.id_kategori);
  });

  await rejects(
    "nama kategori duplikat ditolak 409 DUPLIKAT dan > 30 karakter ditolak 400 VALIDASI",
    async () => {
      await assert.rejects(() => createKategori(admin, { ket_kategori: "Toilet" }), { status: 409, code: "DUPLIKAT" });
      await createKategori(admin, { ket_kategori: "x".repeat(31) });
    },
    (err) => err.status === 400 && err.code === "VALIDASI",
  );

  await rejects(
    "hapus kategori yang sedang dipakai aspirasi ditolak 409 MASIH_DIPAKAI",
    async () => {
      const toilet = (await listKategori(admin)).items.find((k) => k.ket_kategori === "Toilet");
      await deleteKategori(admin, toilet.id_kategori);
    },
    (err) => err.status === 409 && err.code === "MASIH_DIPAKAI",
  );

  summary("CRUD kategori sarana");
} finally {
  await env.close();
}
