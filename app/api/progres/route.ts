import { getSessionUser } from "@/lib/server/auth";
import { AppError, route } from "@/lib/server/http";
import { getProgres } from "@/lib/server/services/aspirasi";

/** Progres perbaikan milik siswa yang login. */
export async function GET() {
  return route(async () => {
    const user = await getSessionUser();
    if (!user) throw new AppError(401, "SESSION_REQUIRED", "Silakan masuk untuk melanjutkan.");
    return { progres: await getProgres(user) };
  });
}
