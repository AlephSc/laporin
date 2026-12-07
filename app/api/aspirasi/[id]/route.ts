import { z } from "zod";
import { getSessionUser } from "@/lib/server/auth";
import type { SessionUser } from "@/lib/types";
import { AppError, assertSameOrigin, parseId, readJson, route } from "@/lib/server/http";
import { getAspirasi, updateFeedback, updateStatus } from "@/lib/server/services/aspirasi";
import { parseInput, STATUS_VALUES } from "@/lib/server/validate";

const schema = z
  .object({
    status: z.enum(STATUS_VALUES).optional(),
    feedback: z.string().trim().max(255, "Umpan balik maksimal 255 karakter.").optional().nullable(),
  })
  .refine((value) => value.status !== undefined || value.feedback !== undefined, "Tidak ada perubahan yang dikirim.");

type Params = { params: Promise<{ id: string }> };

async function aktual(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new AppError(401, "SESSION_REQUIRED", "Silakan masuk untuk melanjutkan.");
  return user;
}

export async function GET(_request: Request, { params }: Params) {
  return route(async () => {
    const id = parseId((await params).id);
    const aspirasi = await getAspirasi(await aktual(), id);
    return { aspirasi };
  });
}

export async function PATCH(request: Request, { params }: Params) {
  return route(async () => {
    assertSameOrigin(request);
    const id = parseId((await params).id);
    const user = await aktual();
    const data = parseInput(schema, await readJson(request));
    const aspirasi = data.status
      ? await updateStatus(user, id, { status: data.status, feedback: data.feedback })
      : await updateFeedback(user, id, { feedback: data.feedback });
    return { aspirasi };
  });
}
