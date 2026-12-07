import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { scryptSync, timingSafeEqual } from "node:crypto";

if (existsSync(".env") && typeof process.loadEnvFile === "function") process.loadEnvFile(".env");

const schema = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
const seed = await readFile(new URL("./seed.sql", import.meta.url), "utf8");
const url = process.env.LAPORIN_TEST_DATABASE_URL || process.env.DATABASE_URL;

let db;
let mode;
let close;

if (url) {
  const { Client } = await import("pg");
  const client = new Client({ connectionString: url });
  await client.connect();
  db = {
    query: (text, values = []) => client.query(text, [...values]),
    exec: (text) => client.query(text),
  };
  mode = "PostgreSQL";
  close = () => client.end();
} else {
  const { PGlite } = await import("@electric-sql/pglite");
  const client = new PGlite({
    initialMemory: 128 * 1024 * 1024,
    postgresqlconf: ["shared_buffers=2MB", "max_connections=4", "work_mem=1MB"],
  });
  db = {
    query: (text, values = []) => client.query(text, [...values]),
    exec: (text) => client.exec(text),
  };
  mode = "PGlite (in-memory)";
  close = () => client.close();
}

let checks = 0;
const ok = (label) => {
  checks += 1;
  console.log(`PASS ${label}`);
};

function verifyScrypt(password, encoded) {
  const [algorithm, salt, digest] = encoded.split("$");
  assert.equal(algorithm, "scrypt");
  assert.equal(encoded.length, 88);
  assert.equal(digest.length, 64);
  const actual = scryptSync(password, salt, 32);
  assert.ok(timingSafeEqual(actual, Buffer.from(digest, "hex")));
}

try {
  console.log(`Self-check database: ${mode}`);
  await db.exec("drop schema public cascade; create schema public;");
  assert.match(schema, /^--/, "schema.sql harus diawali komentar SQL");
  await db.exec(schema);
  await db.exec(seed);
  // Idempotensi: jalankan ulang keduanya.
  await db.exec(schema);
  await db.exec(seed);
  ok("schema.sql + seed.sql dapat dijalankan dua kali (idempoten)");

  const tables = await db.query(
    "select table_name from information_schema.tables where table_schema='public' order by table_name",
  );
  const names = tables.rows.map((row) => row.table_name);
  for (const table of ["admin", "aspirasi", "input_aspirasi", "kategori", "siswa"]) {
    assert.ok(names.includes(table), `tabel ${table} tidak ada`);
  }
  ok("lima tabel utama tersedia");

  const counts = await db.query(`
    select
      (select count(*)::int from admin) as admin,
      (select count(*)::int from siswa) as siswa,
      (select count(*)::int from kategori) as kategori,
      (select count(*)::int from input_aspirasi) as input_aspirasi,
      (select count(*)::int from aspirasi) as aspirasi
  `);
  assert.deepEqual(counts.rows[0], {
    admin: 1,
    siswa: 3,
    kategori: 5,
    input_aspirasi: 3,
    aspirasi: 3,
  });
  ok("seed dua kali tidak menggandakan data (1 admin, 3 siswa, 5 kategori, 3 input_aspirasi, 3 aspirasi)");

  const adminRow = await db.query("select password from admin where username='admin'");
  verifyScrypt("Admin#2026", adminRow.rows[0].password);
  const siswaRow = await db.query("select password from siswa where nis=1001");
  verifyScrypt("Siswa#2026", siswaRow.rows[0].password);
  ok("hash kata sandi seed admin & siswa cocok dengan scrypt (88 karakter)");

  const orphan = await db.query(`
    select count(*)::int as n
    from input_aspirasi i
    left join aspirasi a on a.id_pelaporan = i.id_pelaporan
    where a.id_aspirasi is null
  `);
  assert.equal(orphan.rows[0].n, 0);
  ok("setiap input_aspirasi terhubung 1:1 dengan aspirasi");

  await assert.rejects(
    db.query("insert into admin (username, password) values ('admin', 'scrypt$0000000000000000$00')"),
    /admin_username_key|unique|duplicate/i,
  );
  ok("username admin unik ditolak database");

  await assert.rejects(
    db.query("insert into kategori (ket_kategori) values ('Toilet')"),
    /kategori_ket_kategori_key|unique|duplicate/i,
  );
  ok("ket_kategori unik ditolak database");

  await assert.rejects(
    db.query(
      `insert into aspirasi (id_pelaporan, status, id_kategori)
       select id_pelaporan, 'Ditolak', id_kategori from input_aspirasi limit 1`,
    ),
    /check|constraint/i,
  );
  ok("status di luar Menunggu/Proses/Selesai ditolak");

  await assert.rejects(
    db.query(
      `update aspirasi set status = 'Selesai', feedback = '   '
       where status = 'Menunggu'`,
    ),
    /aspirasi_selesai_feedback|check|constraint/i,
  );
  ok("status Selesai tanpa umpan balik ditolak oleh constraint");

  await assert.rejects(
    db.query(
      `insert into aspirasi (id_pelaporan, status, id_kategori)
       select id_pelaporan, 'Menunggu', id_kategori from input_aspirasi limit 1`,
    ),
    /unique|duplicate/i,
  );
  ok("duplikat id_pelaporan pada aspirasi ditolak");

  await assert.rejects(
    db.query("delete from siswa where nis = 1001"),
    /foreign key|violates|restrict/i,
  );
  await assert.rejects(
    db.query("delete from kategori where ket_kategori = 'Toilet'"),
    /foreign key|violates|restrict/i,
  );
  await assert.rejects(
    db.query("delete from input_aspirasi where id_pelaporan = (select min(id_pelaporan) from input_aspirasi)"),
    /foreign key|violates|restrict/i,
  );
  ok("hapus siswa/kategori/input_aspirasi yang masih dipakai ditolak (restrict)");

  const indexes = await db.query(
    "select indexname from pg_indexes where schemaname = 'public'",
  );
  const idxNames = new Set(indexes.rows.map((r) => r.indexname));
  for (const name of ["idx_input_nis", "idx_input_kategori", "idx_input_created", "idx_asp_status"]) {
    assert.ok(idxNames.has(name), `index ${name} tidak ada`);
  }
  ok("index kolom filter tersedia");

  console.log(`\nSelf-check lulus: ${checks} pemeriksaan.`);
} finally {
  await close();
}
