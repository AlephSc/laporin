import { assert, buatDatabase, check, rejects, summary } from "./helpers.mjs";
import {
  assertActorRole,
  dashboardFor,
  hashPassword,
  issueSessionToken,
  readSessionToken,
  sessionUserForToken,
  signIn,
  verifyPassword,
} from "../lib/server/auth.ts";
import { assertSameOrigin } from "../lib/server/http.ts";
import { securityHeaders } from "../lib/server/security-headers.ts";

const env = await buatDatabase();
console.log(`Database uji: ${env.mode}`);

try {
  await check("hash scrypt menghasilkan salt acak dan memverifikasi sandi dengan tepat", () => {
    const a = hashPassword("Rahasia#123");
    const b = hashPassword("Rahasia#123");
    assert.notEqual(a, b);
    assert.ok(a.length < 100);
    assert.equal(verifyPassword("Rahasia#123", a), true);
    assert.equal(verifyPassword("Salah#123", a), false);
    assert.equal(verifyPassword("Rahasia#123", "plaintext"), false);
  });

  await check("login admin & siswa valid masuk ke peran masing-masing", async () => {
    const admin = await signIn("admin", "ADMIN", "Admin#2026");
    assert.equal(admin.user.role, "admin");
    assert.equal(dashboardFor(admin.user.role), "/admin");
    const adminSession = await sessionUserForToken(admin.token);
    assert.equal(adminSession?.username, "admin");

    const siswa = await signIn("siswa", "1001", "Siswa#2026");
    assert.equal(siswa.user.role, "siswa");
    assert.equal(siswa.user.nis, 1001);
    assert.equal(dashboardFor(siswa.user.role), "/siswa");
    const siswaSession = await sessionUserForToken(siswa.token);
    assert.equal(siswaSession?.nis, 1001);
  });

  await rejects(
    "login admin dengan kata sandi salah ditolak 401",
    () => signIn("admin", "admin", "Salah#2026"),
    (err) => err.status === 401 && err.code === "INVALID_CREDENTIALS",
  );

  await rejects(
    "login siswa dengan NIS tidak dikenal atau non-angka ditolak 401",
    async () => {
      await assert.rejects(() => signIn("siswa", "abc", "Siswa#2026"), { status: 401 });
      await signIn("siswa", "9999", "Siswa#2026");
    },
    (err) => err.status === 401 && err.code === "INVALID_CREDENTIALS",
  );

  await check("token sesi yang dimodifikasi tidak valid dibaca null", () => {
    const valid = issueSessionToken({
      id: 1,
      nama: "admin",
      username: "admin",
      role: "admin",
      nis: null,
      kelas: null,
    });
    assert.ok(readSessionToken(valid));
    assert.equal(readSessionToken(`${valid}x`), null);
    assert.equal(readSessionToken("tidak-valid"), null);
  });

  await rejects(
    "assertActorRole menolak peran yang tidak diizinkan (siswa membuka hak admin)",
    async () => {
      assertActorRole({ id: 1001, nama: "Alya", username: "1001", role: "siswa", nis: 1001, kelas: "XII RPL 1" }, "admin");
    },
    (err) => err.status === 403 && err.code === "FORBIDDEN",
  );

  await check("assertSameOrigin menolak request lintas origin dan menerima same-origin", () => {
    const okReq = new Request("http://localhost:3000/api/aspirasi", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "http://localhost:3000", "sec-fetch-site": "same-origin" },
    });
    assertSameOrigin(okReq);

    const badOrigin = new Request("http://localhost:3000/api/aspirasi", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "https://evil.example" },
    });
    assert.throws(() => assertSameOrigin(badOrigin), { status: 403, code: "INVALID_ORIGIN" });

    const crossSite = new Request("http://localhost:3000/api/aspirasi", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "http://localhost:3000", "sec-fetch-site": "cross-site" },
    });
    assert.throws(() => assertSameOrigin(crossSite), { status: 403, code: "INVALID_ORIGIN" });
  });

  await check("securityHeaders menyertakan CSP, X-Frame-Options DENY, dan nosniff", () => {
    const headers = Object.fromEntries(securityHeaders().map((h) => [h.key, h.value]));
    assert.ok(headers["Content-Security-Policy"].includes("frame-ancestors 'none'"));
    assert.equal(headers["X-Frame-Options"], "DENY");
    assert.equal(headers["X-Content-Type-Options"], "nosniff");
  });

  summary("Autentikasi & keamanan P3 Laporin");
} finally {
  await env.close();
}
