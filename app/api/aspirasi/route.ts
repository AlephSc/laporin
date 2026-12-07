import { getSessionUser } from "@/lib/server/auth";
import { AppError, assertSameOrigin, readJson, route } from "@/lib/server/http";
import { createAspirasi, listAspirasi, listAspirasiSaya } from "@/lib/server/services/aspirasi";

function filtersFrom(request: Request): Record<string, string> {
  const params = new URL(request.url).searchParams;
  return Object.fromEntries([...params.entries()].filter(([, value]) => value !== ""));
}

export async function GET(request: Request) {
  return route(async () => {
    const user = await getSessionUser();
    if (!user) throw new AppError(401, "SESSION_REQUIRED", "Silakan masuk untuk melanjutkan.");
    const filters = filtersFrom(request);
    if (user.role === "admin") return listAspirasi(user, filters);
    return listAspirasiSaya(user, filters);
  });
}

export async function POST(request: Request) {
  return route(async () => {
    assertSameOrigin(request);
    const user = await getSessionUser();
    if (!user) throw new AppError(401, "SESSION_REQUIRED", "Silakan masuk untuk melanjutkan.");
    const aspirasi = await createAspirasi(user, await readJson(request));
    return { aspirasi };
  }, 201);
}
