import { z } from "zod";
import type { KategoriRow, Pagination, SessionUser } from "@/lib/types";
import { assertActorRole } from "../auth";
import { query } from "../db";
import { AppError, mapDbError } from "../errors";
import { parseInput } from "../validate";

const listSchema = z.object({
  q: z.string().trim().max(50).optional().nullable(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const writeSchema = z.object({
  ket_kategori: z
    .string()
    .trim()
    .min(1, "Nama kategori wajib diisi.")
    .max(30, "Nama kategori maksimal 30 karakter."),
});

type ListResult = { items: KategoriRow[]; pagination: Pagination };

/** Siswa perlu daftar kategori untuk formulir; admin perlu daftar lengkap dengan jumlah pemakaian. */
export async function listKategori(actor: SessionUser, input: unknown = {}): Promise<ListResult> {
  assertActorRole(actor, "admin", "siswa");
  const data = parseInput(listSchema, input);
  const values: unknown[] = [];
  let where = "";
  if (data.q) {
    values.push(`%${data.q}%`);
    where = `where k.ket_kategori ilike $${values.length}`;
  }

  const count = await query<{ n: number }>(
    `select count(*)::int as n from kategori k ${where}`,
    values,
  );
  const total = Number(count.rows[0]?.n ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / data.limit));
  const page = Math.min(data.page, totalPages);
  const offset = (page - 1) * data.limit;

  const result = await query<KategoriRow>(
    `select k.id_kategori, k.ket_kategori,
            count(i.id_pelaporan)::int as jumlah
     from kategori k
     left join input_aspirasi i on i.id_kategori = k.id_kategori
     ${where}
     group by k.id_kategori, k.ket_kategori
     order by k.ket_kategori asc
     limit $${values.length + 1} offset $${values.length + 2}`,
    [...values, data.limit, offset],
  );

  return {
    items: result.rows.map((row) => ({
      id_kategori: Number(row.id_kategori),
      ket_kategori: row.ket_kategori,
      jumlah: Number(row.jumlah ?? 0),
    })),
    pagination: { page, limit: data.limit, total, totalPages },
  };
}

export async function createKategori(actor: SessionUser, input: unknown): Promise<KategoriRow> {
  assertActorRole(actor, "admin");
  const data = parseInput(writeSchema, input);
  try {
    const result = await query<KategoriRow>(
      `insert into kategori (ket_kategori) values ($1)
       returning id_kategori, ket_kategori`,
      [data.ket_kategori],
    );
    return { ...result.rows[0], jumlah: 0 };
  } catch (error) {
    throw mapDbError(error) ?? error;
  }
}

export async function updateKategori(actor: SessionUser, id: number, input: unknown): Promise<KategoriRow> {
  assertActorRole(actor, "admin");
  const data = parseInput(writeSchema, input);
  try {
    const result = await query<KategoriRow>(
      `update kategori set ket_kategori = $1 where id_kategori = $2
       returning id_kategori, ket_kategori`,
      [data.ket_kategori, id],
    );
    if (!result.rows[0]) throw new AppError(404, "TIDAK_DITEMUKAN", "Kategori tidak ditemukan.");
    return result.rows[0];
  } catch (error) {
    throw mapDbError(error) ?? error;
  }
}

export async function deleteKategori(actor: SessionUser, id: number): Promise<{ id_kategori: number }> {
  assertActorRole(actor, "admin");
  try {
    const result = await query<{ id_kategori: number }>(
      "delete from kategori where id_kategori = $1 returning id_kategori",
      [id],
    );
    if (!result.rows[0]) throw new AppError(404, "TIDAK_DITEMUKAN", "Kategori tidak ditemukan.");
    return { id_kategori: Number(result.rows[0].id_kategori) };
  } catch (error) {
    throw mapDbError(error) ?? error;
  }
}
