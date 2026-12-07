import { getSessionUser } from "@/lib/server/auth";
import { AppError, route } from "@/lib/server/http";
import { listAspirasiSaya } from "@/lib/server/services/aspirasi";

function filtersFrom(request: Request): Record<string, string> {
  const params = new URL(request.url).searchParams;
  return Object.fromEntries([...params.entries()].filter(([, value]) => value !== ""));
}

/** Histori milik siswa yang sedang login; parameter nis dari klien selalu diabaikan. */
export async function GET(request: Request) {
  return route(async () => {
    const user = await getSessionUser();
    if (!user) throw new AppError(401, "SESSION_REQUIRED", "Silakan masuk untuk melanjutkan.");
    return listAspirasiSaya(user, filtersFrom(request));
  });
}
