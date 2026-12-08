import { z } from "zod";
import type { AspirasiList, AspirasiRow, Pagination, SessionUser, StatusAspirasi } from "@/lib/types";
import { assertActorRole } from "../auth";
import { query, withTransaction } from "../db";
import { AppError } from "../errors";
import { dateString, monthString, parseInput, STATUS_VALUES } from "../validate";

const listSchema = z.object({
  dari: dateString.optional().nullable(),
  sampai: dateString.optional().nullable(),
  bulan: monthString.optional().nullable(),
  nis: z.coerce.number().int().positive().optional().nullable(),
  siswa: z.string().trim().max(50).optional().nullable(),
  kategori: z.coerce.number().int().positive().optional().nullable(),
  status: z.enum(STATUS_VALUES).optional().nullable(),
  urut: z.enum(["dibuat", "diperbarui"]).default("dibuat"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

type ListInput = z.infer<typeof listSchema>;

const buatSchema = z.object({
  id_kategori: z.coerce.number().int("Kategori tidak valid.").positive("Pilih kategori."),
  lokasi: z.string().trim().min(1, "Lokasi wajib diisi.").max(50, "Lokasi maksimal 50 karakter."),
  ket: z.string().trim().min(1, "Keterangan wajib diisi.").max(50, "Keterangan maksimal 50 karakter."),
});

const statusSchema = z.object({
  status: z.enum(STATUS_VALUES),
  feedback: z.string().trim().max(255, "Umpan balik maksimal 255 karakter.").optional().nullable(),
});

const feedbackSchema = z.object({
  feedback: z.string().trim().max(255, "Umpan balik maksimal 255 karakter.").optional().nullable(),
});

type DbRow = {
  id_aspirasi: number;
  id_pelaporan: number;
  nis: number;
  nama: string;
  kelas: string;
  id_kategori: number;
  ket_kategori: string;
  lokasi: string;
  ket: string;
  status: StatusAspirasi;
  feedback: string | null;
  created_at: string | Date;
  updated_at: string | Date;
};

function iso(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapRow(row: DbRow): AspirasiRow {
  return {
    id_aspirasi: Number(row.id_aspirasi),
    id_pelaporan: Number(row.id_pelaporan),
    nis: Number(row.nis),
    nama: row.nama,
    kelas: row.kelas,
    id_kategori: Number(row.id_kategori),
    ket_kategori: row.ket_kategori,
    lokasi: row.lokasi,
    ket: row.ket,
    status: row.status,
    feedback: row.feedback,
    created_at: iso(row.created_at),
    updated_at: iso(row.updated_at),
  };
}

const SELECT = `
  select a.id_aspirasi, a.id_pelaporan, i.nis, s.nama, s.kelas,
         i.id_kategori, k.ket_kategori, i.lokasi, i.ket,
         a.status, a.feedback, i.created_at, a.updated_at
  from aspirasi a
  join input_aspirasi i on i.id_pelaporan = a.id_pelaporan
  join siswa s on s.nis = i.nis
  join kategori k on k.id_kategori = i.id_kategori
`;

function buildFilter(input: ListInput, forcedNis?: number) {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (forcedNis) {
    values.push(forcedNis);
    conditions.push(`i.nis = $${values.length}`);
  } else if (input.nis) {
    values.push(input.nis);
    conditions.push(`i.nis = $${values.length}`);
  }

  if (input.dari) {
    values.push(input.dari);
    conditions.push(`i.created_at >= (($${values.length}::date)::timestamp at time zone 'Asia/Jakarta')`);
  }
  if (input.sampai) {
    values.push(input.sampai);
    conditions.push(`i.created_at < ((($${values.length}::date + 1)::timestamp) at time zone 'Asia/Jakarta')`);
  }
  if (input.bulan) {
    values.push(`${input.bulan}-01`);
    const start = values.length;
    values.push(`${input.bulan}-01`);
    const end = values.length;
    conditions.push(`i.created_at >= (($${start}::date)::timestamp at time zone 'Asia/Jakarta')`);
    conditions.push(`i.created_at < ((($${end}::date + interval '1 month')::timestamp) at time zone 'Asia/Jakarta')`);
  }
  if (input.siswa) {
    values.push(`%${input.siswa}%`);
    const idx = values.length;
    conditions.push(`(s.nama ilike $${idx} or i.nis::text ilike $${idx})`);
  }
  if (input.kategori) {
    values.push(input.kategori);
    conditions.push(`i.id_kategori = $${values.length}`);
  }
  if (input.status) {
    values.push(input.status);
    conditions.push(`a.status = $${values.length}`);
  }

  if (input.dari && input.sampai && input.dari > input.sampai) {
    throw new AppError(400, "RENTANG_TIDAK_VALID", "Tanggal awal tidak boleh melewati tanggal akhir.");
  }

  return { where: conditions.length ? `where ${conditions.join(" and ")}` : "", values };
}

async function listInternal(input: unknown, forcedNis?: number): Promise<AspirasiList> {
  const data = parseInput(listSchema, input);
  const { where, values } = buildFilter(data, forcedNis);

  const count = await query<{ n: number }>(`select count(*)::int as n from aspirasi a
    join input_aspirasi i on i.id_pelaporan = a.id_pelaporan
    join siswa s on s.nis = i.nis ${where}`, values);
  const total = Number(count.rows[0]?.n ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / data.limit));
  const page = Math.min(data.page, totalPages);
  const offset = (page - 1) * data.limit;
  const listValues = [...values, data.limit, offset];

  const result = await query<DbRow>(
    `${SELECT} ${where}
     order by ${data.urut === "diperbarui" ? "a.updated_at desc" : "i.created_at desc"}, a.id_aspirasi desc
     limit $${values.length + 1} offset $${values.length + 2}`,
    listValues,
  );

  return {
    items: result.rows.map(mapRow),
    pagination: {
      page,
      limit: data.limit,
      total,
      totalPages,
    } satisfies Pagination,
  };
}

/** Admin: daftar seluruh aspirasi dengan filter tanggal, bulan, siswa, kategori, status. */
export async function listAspirasi(actor: SessionUser, input: unknown): Promise<AspirasiList> {
  assertActorRole(actor, "admin");
  return listInternal(input);
}

/** Siswa: hanya aspirasi miliknya sendiri. */
export async function listAspirasiSaya(actor: SessionUser, input: unknown = {}): Promise<AspirasiList> {
  assertActorRole(actor, "siswa");
  if (!actor.nis) throw new AppError(403, "FORBIDDEN", "Akun siswa tidak memiliki NIS.");
  return listInternal(input, actor.nis);
}

/** Admin boleh melihat semua; siswa hanya miliknya. */
export async function getAspirasi(actor: SessionUser, id: number): Promise<AspirasiRow> {
  assertActorRole(actor, "admin", "siswa");
  const values: unknown[] = [id];
  let where = "where a.id_aspirasi = $1";
  if (actor.role === "siswa") {
    values.push(actor.nis);
    where += ` and i.nis = $2`;
  }
  const result = await query<DbRow>(`${SELECT} ${where} limit 1`, values);
  const row = result.rows[0];
  if (!row) throw new AppError(404, "TIDAK_DITEMUKAN", "Aspirasi tidak ditemukan.");
  return mapRow(row);
}

/** Siswa mengirim form; input_aspirasi + aspirasi dibuat dalam satu transaksi. */
export async function createAspirasi(actor: SessionUser, input: unknown): Promise<AspirasiRow> {
  assertActorRole(actor, "siswa");
  if (!actor.nis) throw new AppError(403, "FORBIDDEN", "Akun siswa tidak memiliki NIS.");
  const data = parseInput(buatSchema, input);

  return withTransaction(async (tx) => {
    const kategori = await tx.query<{ id_kategori: number }>(
      "select id_kategori from kategori where id_kategori = $1 limit 1",
      [data.id_kategori],
    );
    if (!kategori.rows[0]) throw new AppError(404, "KATEGORI_TIDAK_ADA", "Kategori tidak ditemukan.");

    const inputRow = await tx.query<{ id_pelaporan: number; created_at: string | Date }>(
      `insert into input_aspirasi (nis, id_kategori, lokasi, ket)
       values ($1, $2, $3, $4) returning id_pelaporan, created_at`,
      [actor.nis, data.id_kategori, data.lokasi, data.ket],
    );

    const aspirasiRow = await tx.query<{ id_aspirasi: number }>(
      `insert into aspirasi (id_pelaporan, status, id_kategori)
       values ($1, 'Menunggu', $2) returning id_aspirasi`,
      [inputRow.rows[0].id_pelaporan, data.id_kategori],
    );

    const result = await tx.query<DbRow>(`${SELECT} where a.id_aspirasi = $1 limit 1`, [
      aspirasiRow.rows[0].id_aspirasi,
    ]);
    return mapRow(result.rows[0]);
  });
}

export async function updateStatus(actor: SessionUser, id: number, input: unknown): Promise<AspirasiRow> {
  assertActorRole(actor, "admin");
  const data = parseInput(statusSchema, input);
  return withTransaction(async (tx) => {
    const current = await tx.query<{ status: StatusAspirasi; feedback: string | null }>(
      "select status, feedback from aspirasi where id_aspirasi = $1 for update",
      [id],
    );
    const row = current.rows[0];
    if (!row) throw new AppError(404, "TIDAK_DITEMUKAN", "Aspirasi tidak ditemukan.");

    const transitions: Record<StatusAspirasi, StatusAspirasi[]> = {
      Menunggu: ["Menunggu", "Proses"],
      Proses: ["Proses", "Selesai"],
      Selesai: ["Selesai"],
    };
    if (!transitions[row.status].includes(data.status)) {
      throw new AppError(
        409,
        "URUTAN_STATUS",
        `Status tidak dapat berpindah dari ${row.status} ke ${data.status}. Ikuti alur Menunggu → Proses → Selesai.`,
      );
    }

    const feedback = data.feedback === undefined ? row.feedback : data.feedback?.trim() || null;
    if (data.status === "Selesai" && !feedback) {
      throw new AppError(400, "FEEDBACK_WAJIB", "Isi umpan balik sebelum menandai aspirasi Selesai.");
    }

    const updated = await tx.query<{ id_aspirasi: number }>(
      "update aspirasi set status = $1, feedback = $2, updated_at = now() where id_aspirasi = $3 returning id_aspirasi",
      [data.status, feedback, id],
    );
    if (!updated.rows[0]) throw new AppError(404, "TIDAK_DITEMUKAN", "Aspirasi tidak ditemukan.");

    const result = await tx.query<DbRow>(`${SELECT} where a.id_aspirasi = $1 limit 1`, [id]);
    return mapRow(result.rows[0]);
  });
}

export async function updateFeedback(actor: SessionUser, id: number, input: unknown): Promise<AspirasiRow> {
  assertActorRole(actor, "admin");
  const data = parseInput(feedbackSchema, input);
  const feedback = data.feedback?.trim() || null;

  return withTransaction(async (tx) => {
    const current = await tx.query<{ status: StatusAspirasi; feedback: string | null }>(
      "select status, feedback from aspirasi where id_aspirasi = $1 for update",
      [id],
    );
    const row = current.rows[0];
    if (!row) throw new AppError(404, "TIDAK_DITEMUKAN", "Aspirasi tidak ditemukan.");
    if (row.status === "Selesai" && !feedback) {
      throw new AppError(400, "FEEDBACK_WAJIB", "Umpan balik tidak boleh kosong untuk aspirasi Selesai.");
    }

    await tx.query("update aspirasi set feedback = $1, updated_at = now() where id_aspirasi = $2", [feedback, id]);
    const result = await tx.query<DbRow>(`${SELECT} where a.id_aspirasi = $1 limit 1`, [id]);
    return mapRow(result.rows[0]);
  });
}

async function hitungStatus(where: string, values: unknown[]) {
  const result = await query<{
    total: number;
    menunggu: number;
    proses: number;
    selesai: number;
  }>(
    `select count(*)::int as total,
            count(*) filter (where a.status = 'Menunggu')::int as menunggu,
            count(*) filter (where a.status = 'Proses')::int as proses,
            count(*) filter (where a.status = 'Selesai')::int as selesai
     from aspirasi a join input_aspirasi i on i.id_pelaporan = a.id_pelaporan ${where}`,
    values,
  );
  const row = result.rows[0];
  const total = Number(row?.total ?? 0);
  const selesai = Number(row?.selesai ?? 0);
  return {
    total,
    menunggu: Number(row?.menunggu ?? 0),
    proses: Number(row?.proses ?? 0),
    selesai,
    persen: total ? Math.round((selesai / total) * 100) : 0,
  };
}

export async function getProgres(actor: SessionUser) {
  assertActorRole(actor, "siswa");
  if (!actor.nis) throw new AppError(403, "FORBIDDEN", "Akun siswa tidak memiliki NIS.");
  return hitungStatus("where i.nis = $1", [actor.nis]);
}

export async function getStatistikAdmin(actor: SessionUser) {
  assertActorRole(actor, "admin");
  return hitungStatus("", []);
}
