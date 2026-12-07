import { z } from "zod";
import type { Pagination, SessionUser, SiswaRingkas } from "@/lib/types";
import { assertActorRole } from "../auth";
import { query } from "../db";
import { parseInput } from "../validate";

const listSchema = z.object({
  q: z.string().trim().max(50).optional().nullable(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

/** Daftar siswa untuk filter "per siswa" di admin. Tidak pernah dipakai siswa. */
export async function listSiswa(
  actor: SessionUser,
  input: unknown = {},
): Promise<{ items: SiswaRingkas[]; pagination: Pagination }> {
  assertActorRole(actor, "admin");
  const data = parseInput(listSchema, input);
  const values: unknown[] = [];
  let where = "";
  if (data.q) {
    values.push(`%${data.q}%`);
    where = `where nama ilike $${values.length} or nis::text ilike $${values.length}`;
  }

  const count = await query<{ n: number }>(`select count(*)::int as n from siswa ${where}`, values);
  const total = Number(count.rows[0]?.n ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / data.limit));
  const page = Math.min(data.page, totalPages);
  const offset = (page - 1) * data.limit;

  const result = await query<SiswaRingkas>(
    `select nis, nama, kelas from siswa ${where}
     order by nama asc, nis asc
     limit $${values.length + 1} offset $${values.length + 2}`,
    [...values, data.limit, offset],
  );

  return {
    items: result.rows.map((row) => ({ nis: Number(row.nis), nama: row.nama, kelas: row.kelas })),
    pagination: { page, limit: data.limit, total, totalPages },
  };
}
