import { getSessionUser } from "@/lib/server/auth";
import { AppError, assertSameOrigin, readJson, route } from "@/lib/server/http";
import { createKategori, listKategori } from "@/lib/server/services/kategori";

function paramsFrom(request: Request) {
  const params = new URL(request.url).searchParams;
  const values: Record<string, string> = {};
  for (const [key, value] of params.entries()) if (value !== "") values[key] = value;
  return values;
}

export async function GET(request: Request) {
  return route(async () => {
    const user = await getSessionUser();
    if (!user) throw new AppError(401, "SESSION_REQUIRED", "Silakan masuk untuk melanjutkan.");
    return listKategori(user, paramsFrom(request));
  });
}

export async function POST(request: Request) {
  return route(async () => {
    assertSameOrigin(request);
    const user = await getSessionUser();
    if (!user) throw new AppError(401, "SESSION_REQUIRED", "Silakan masuk untuk melanjutkan.");
    const kategori = await createKategori(user, await readJson(request));
    return { kategori };
  }, 201);
}
