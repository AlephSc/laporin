import { z } from "zod";
import { getSessionUser } from "@/lib/server/auth";
import { AppError, assertSameOrigin, parseId, readJson, route } from "@/lib/server/http";
import { updateStatus } from "@/lib/server/services/aspirasi";
import { parseInput, STATUS_VALUES } from "@/lib/server/validate";

const schema = z.object({
  status: z.enum(STATUS_VALUES),
  feedback: z.string().trim().max(255, "Umpan balik maksimal 255 karakter.").optional().nullable(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  return route(async () => {
    assertSameOrigin(request);
    const user = await getSessionUser();
    if (!user) throw new AppError(401, "SESSION_REQUIRED", "Silakan masuk untuk melanjutkan.");
    const data = parseInput(schema, await readJson(request));
    const aspirasi = await updateStatus(user, parseId((await params).id), data);
    return { aspirasi };
  });
}
