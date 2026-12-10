import { cookies } from "next/headers";
import { z } from "zod";
import { sessionCookie, signIn } from "@/lib/server/auth";
import { assertSameOrigin, readJson, route } from "@/lib/server/http";
import { assertRateLimit, clearAttempts, rateLimitKey, recordAttempt } from "@/lib/server/rate-limit";
import { parseInput } from "@/lib/server/validate";

const schema = z.object({
  role: z.enum(["admin", "siswa"], "Peran tidak valid."),
  identifier: z.string().trim().min(1, "NIS atau username wajib diisi.").max(50),
  password: z.string().min(1, "Kata sandi wajib diisi.").max(200),
});

export async function POST(request: Request) {
  return route(async () => {
    assertSameOrigin(request);
    const data = parseInput(schema, await readJson(request));
    const key = rateLimitKey(request, data.identifier);
    assertRateLimit(key, { global: true });
    const { token, user } = await signIn(data.role, data.identifier, data.password).catch((error: unknown) => {
      recordAttempt(key, { global: true });
      throw error;
    });
    clearAttempts(key);
    const cookie = sessionCookie(token, request);
    const jar = await cookies();
    jar.set(cookie.name, cookie.value, cookie.options);
    return { user };
  });
}
