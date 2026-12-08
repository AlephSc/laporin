import type { Role, SessionUser } from "@/lib/types";
import { query } from "./db";
import { AppError } from "./errors";
import { requestOrigin } from "./request";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "laporin_session";
const MAX_AGE = 60 * 60 * 12;
const ROLES: Role[] = ["admin", "siswa"];
const DEV_SECRET = "laporin-development-secret-jangan-dipakai-di-produksi-2026";

type Payload = { id: number; role: Role; exp: number };

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (value && value.length >= 32) return value;
  if (process.env.NODE_ENV !== "production" || process.env.LAPORIN_ALLOW_DEV_SECRET === "1") return DEV_SECRET;
  throw new AppError(500, "AUTH_NOT_CONFIGURED", "AUTH_SECRET belum dikonfigurasi di server.");
}

function mac(body: string): string {
  return createHmac("sha256", secret()).update(body).digest("base64url");
}

/** Hash scrypt dengan salt acak; total < 100 karakter agar muat varchar(100). */
export function hashPassword(password: string, salt = randomBytes(8).toString("hex")): string {
  return `scrypt$${salt}$${scryptSync(password, salt, 32).toString("hex")}`;
}

export function verifyPassword(password: string, encoded: string): boolean {
  const [algorithm, salt, digest] = encoded.split("$");
  if (algorithm !== "scrypt" || !salt || !digest || !/^[0-9a-f]{64}$/i.test(digest)) return false;
  const expected = Buffer.from(digest, "hex");
  const actual = scryptSync(password, salt, expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function issueSessionToken(user: SessionUser): string {
  const body = Buffer.from(
    JSON.stringify({ id: user.id, role: user.role, exp: Math.floor(Date.now() / 1000) + MAX_AGE }),
  ).toString("base64url");
  return `${body}.${mac(body)}`;
}

export function readSessionToken(token?: string | null): Payload | null {
  if (!token || token.length > 2048) return null;
  const [body, signature, extra] = token.split(".");
  if (!body || !signature || extra) return null;
  const expected = mac(body);
  if (signature.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const value = JSON.parse(Buffer.from(body, "base64url").toString()) as Payload;
    if (!Number.isSafeInteger(value.id) || value.id <= 0) return null;
    if (!ROLES.includes(value.role)) return null;
    if (!Number.isSafeInteger(value.exp) || value.exp <= Math.floor(Date.now() / 1000)) return null;
    return value;
  } catch {
    return null;
  }
}

type AdminDb = { id_admin: number; username: string; password: string };
type SiswaDb = { nis: number; nama: string; kelas: string; password: string };

function adminUser(row: AdminDb): SessionUser {
  return {
    id: Number(row.id_admin),
    nama: row.username,
    username: row.username,
    role: "admin",
    nis: null,
    kelas: null,
  };
}

function siswaUser(row: SiswaDb): SessionUser {
  return {
    id: Number(row.nis),
    nama: row.nama,
    username: String(row.nis),
    role: "siswa",
    nis: Number(row.nis),
    kelas: row.kelas,
  };
}

/** Verifikasi token lalu baca ulang akun pada tabel peran yang benar. */
export async function sessionUserForToken(token?: string | null): Promise<SessionUser | null> {
  const payload = readSessionToken(token);
  if (!payload) return null;

  if (payload.role === "admin") {
    const result = await query<AdminDb>("select id_admin, username, password from admin where id_admin = $1 limit 1", [
      payload.id,
    ]);
    const row = result.rows[0];
    return row ? adminUser(row) : null;
  }

  const result = await query<SiswaDb>("select nis, nama, kelas, password from siswa where nis = $1 limit 1", [
    payload.id,
  ]);
  const row = result.rows[0];
  return row ? siswaUser(row) : null;
}

function tokenFromRequest(request: Request): string | undefined {
  return request.headers
    .get("cookie")
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const { cookies } = await import("next/headers");
  const jar = await cookies();
  return sessionUserForToken(jar.get(SESSION_COOKIE)?.value);
}

export async function getSessionUserFromRequest(request: Request): Promise<SessionUser | null> {
  return sessionUserForToken(tokenFromRequest(request));
}

export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new AppError(401, "SESSION_REQUIRED", "Silakan masuk untuk melanjutkan.");
  if (!roles.includes(user.role)) {
    throw new AppError(403, "FORBIDDEN", "Peran Anda tidak diizinkan membuka bagian ini.");
  }
  return user;
}

export function assertActorRole(actor: SessionUser | null | undefined, ...roles: Role[]): SessionUser {
  if (!actor) throw new AppError(401, "SESSION_REQUIRED", "Silakan masuk untuk melanjutkan.");
  if (!roles.includes(actor.role)) {
    throw new AppError(403, "FORBIDDEN", "Peran Anda tidak diizinkan melakukan tindakan ini.");
  }
  return actor;
}

export type SignInResult = { token: string; user: SessionUser };

export async function signIn(role: Role, identifier: string, password: string): Promise<SignInResult> {
  if (role === "admin") {
    const result = await query<AdminDb>("select id_admin, username, password from admin where lower(username) = lower($1) limit 1", [
      identifier,
    ]);
    const row = result.rows[0];
    if (!row || !verifyPassword(password, row.password)) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Username atau kata sandi salah.");
    }
    const user = adminUser(row);
    return { token: issueSessionToken(user), user };
  }

  if (!/^\d{1,10}$/.test(identifier)) {
    throw new AppError(401, "INVALID_CREDENTIALS", "NIS atau kata sandi salah.");
  }
  const nis = Number(identifier);
  if (!Number.isSafeInteger(nis) || nis <= 0 || nis > 2_147_483_647) {
    throw new AppError(401, "INVALID_CREDENTIALS", "NIS atau kata sandi salah.");
  }
  const result = await query<SiswaDb>("select nis, nama, kelas, password from siswa where nis = $1 limit 1", [
    nis,
  ]);
  const row = result.rows[0];
  if (!row || !verifyPassword(password, row.password)) {
    throw new AppError(401, "INVALID_CREDENTIALS", "NIS atau kata sandi salah.");
  }
  const user = siswaUser(row);
  return { token: issueSessionToken(user), user };
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function cookieSecure(request?: Request): boolean {
  if (process.env.NODE_ENV !== "production") return false;
  if (!request) return true;
  return !LOCAL_HOSTS.has(new URL(requestOrigin(request)).hostname);
}

export function sessionCookie(token: string, request?: Request) {
  return {
    name: SESSION_COOKIE,
    value: token,
    options: {
      httpOnly: true,
      secure: cookieSecure(request),
      sameSite: "lax" as const,
      path: "/",
      maxAge: MAX_AGE,
    },
  };
}

export function clearSessionCookie(request?: Request) {
  return {
    name: SESSION_COOKIE,
    value: "",
    options: {
      httpOnly: true,
      secure: cookieSecure(request),
      sameSite: "lax" as const,
      path: "/",
      maxAge: 0,
    },
  };
}

export function dashboardFor(role: Role): string {
  return role === "admin" ? "/admin" : "/siswa";
}
