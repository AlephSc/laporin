import { getSessionUser } from "@/lib/server/auth";
import type { SessionUser } from "@/lib/types";
import { AppError, assertSameOrigin, parseId, readJson, route } from "@/lib/server/http";
import { deleteKategori, updateKategori } from "@/lib/server/services/kategori";

type Params = { params: Promise<{ id: string }> };

async function admin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new AppError(401, "SESSION_REQUIRED", "Silakan masuk untuk melanjutkan.");
  return user;
}

export async function PATCH(request: Request, { params }: Params) {
  return route(async () => {
    assertSameOrigin(request);
    const id = parseId((await params).id);
    const kategori = await updateKategori(await admin(), id, await readJson(request));
    return { kategori };
  });
}

export async function DELETE(request: Request, { params }: Params) {
  return route(async () => {
    assertSameOrigin(request);
    const id = parseId((await params).id);
    const hasil = await deleteKategori(await admin(), id);
    return { ok: true, ...hasil };
  });
}
