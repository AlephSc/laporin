import { ambilAdmin, ambilSiswa, assert, buatDatabase, check, rejects, summary } from "./helpers.mjs";
import {
  getAspirasi,
  getProgres,
  getStatistikAdmin,
  listAspirasiSaya,
  updateFeedback,
  updateStatus,
} from "../lib/server/services/aspirasi.ts";

const env = await buatDatabase();
console.log(`Database uji: ${env.mode}`);

try {
  const admin = await ambilAdmin(env.db);
  const alya = await ambilSiswa(env.db, 1001);
  const menungguItem = (await listAspirasiSaya(alya, {})).items.find((i) => i.status === "Menunggu");
  assert.ok(menungguItem);

  await rejects(
    "lompat status Menunggu -> Selesai ditolak 409 URUTAN_STATUS",
    () => updateStatus(admin, menungguItem.id_aspirasi, { status: "Selesai", feedback: "Langsung beres" }),
    (err) => err.status === 409 && err.code === "URUTAN_STATUS",
  );

  await check("transisi Menunggu -> Proses berhasil dan langsung terlihat oleh siswa", async () => {
    const updated = await updateStatus(admin, menungguItem.id_aspirasi, {
      status: "Proses",
      feedback: "Teknisi sedang memeriksa keran.",
    });
    assert.equal(updated.status, "Proses");

    const dariSiswa = await getAspirasi(alya, menungguItem.id_aspirasi);
    assert.equal(dariSiswa.status, "Proses");
    assert.equal(dariSiswa.feedback, "Teknisi sedang memeriksa keran.");
  });

  await rejects(
    "mundur status Proses -> Menunggu ditolak 409 URUTAN_STATUS",
    () => updateStatus(admin, menungguItem.id_aspirasi, { status: "Menunggu" }),
    (err) => err.status === 409 && err.code === "URUTAN_STATUS",
  );

  await rejects(
    "status Selesai tanpa umpan balik ditolak 400 FEEDBACK_WAJIB",
    () => updateStatus(admin, menungguItem.id_aspirasi, { status: "Selesai", feedback: "   " }),
    (err) => err.status === 400 && err.code === "FEEDBACK_WAJIB",
  );

  await check("transisi Proses -> Selesai dengan umpan balik memperbarui progres & statistik", async () => {
    const done = await updateStatus(admin, menungguItem.id_aspirasi, {
      status: "Selesai",
      feedback: "Keran baru sudah dipasang.",
    });
    assert.equal(done.status, "Selesai");

    const edited = await updateFeedback(admin, menungguItem.id_aspirasi, {
      feedback: "Keran baru sudah dipasang dan diuji tanpa bocor.",
    });
    assert.equal(edited.feedback, "Keran baru sudah dipasang dan diuji tanpa bocor.");

    await assert.rejects(
      () => updateFeedback(admin, menungguItem.id_aspirasi, { feedback: "" }),
      (err) => err.status === 400 && err.code === "FEEDBACK_WAJIB",
    );

    const progresAlya = await getProgres(alya);
    assert.deepEqual(progresAlya, { total: 2, menunggu: 0, proses: 0, selesai: 2, persen: 100 });

    const statAdmin = await getStatistikAdmin(admin);
    assert.deepEqual(statAdmin, { total: 3, menunggu: 0, proses: 1, selesai: 2, persen: 67 });
  });

  summary("Transisi status, umpan balik, dan progres");
} finally {
  await env.close();
}
