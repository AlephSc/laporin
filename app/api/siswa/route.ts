import { getSessionUser } from "@/lib/server/auth";
import { AppError, route } from "@/lib/server/http";
import { listSiswa } from "@/lib/server/services/siswa";

function paramsFrom(request: Request): Record<string, string> {
  const params = new URL(request.url).searchParams;
  return Object.fromEntries([...params.entries()].filter(([, value]) => value !== ""));
}

/** Daftar siswa untuk filter admin; siswa tidak boleh membaca daftar ini. */
export async function GET(request: Request) {
  return route(async () => {
    const user = await getSessionUser();
    if (!user) throw new AppError(401, "SESSION_REQUIRED", "Silakan masuk untuk melanjutkan.");
    return listSiswa(user, paramsFrom(request));
  });
}
