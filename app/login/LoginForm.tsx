"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, GraduationCap, LoaderCircle, LogIn, ShieldCheck } from "lucide-react";
import type { Role } from "@/lib/types";

export type DemoAccount = {
  role: Role;
  label: string;
  identifier: string;
  password: string;
};

/**
 * Kredensial demo hanya dikirim server bila gerbang demo aktif.
 * Di produksi tanpa LAPORIN_SHOW_DEMO=1, array ini kosong dan tidak ada
 * kata sandi plaintext yang masuk ke bundle client.
 */
export default function LoginForm({
  showDemo = false,
  demoAccounts = [],
}: {
  showDemo?: boolean;
  demoAccounts?: DemoAccount[];
}) {
  const router = useRouter();
  const [role, setRole] = useState<Role>("siswa");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function gantiRole(value: Role) {
    if (busy) return;
    setRole(value);
    setIdentifier("");
    setPassword("");
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: window.location.origin,
        },
        body: JSON.stringify({ role, identifier, password }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(body?.error?.message || "Tidak dapat masuk. Coba lagi.");
      }
      router.replace(body?.user?.role === "admin" ? "/admin" : "/siswa");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Tidak dapat masuk. Coba lagi.");
      setBusy(false);
    }
  }

  function isiDemo(item: DemoAccount) {
    setRole(item.role);
    setIdentifier(item.identifier);
    setPassword(item.password);
    setError("");
  }

  return (
    <div className="login-card">
      <div className="login-brand mobile-brand">
        <span className="brand-mark" aria-hidden="true">
          <ShieldCheck size={22} />
        </span>
        <span>
          <strong>Laporin</strong>
          <span>Lapor sarana, pantau tuntas.</span>
        </span>
      </div>

      <h2>Masuk ke ruang kerja</h2>
      <p className="login-sub">Pilih peran Anda. Siswa memakai NIS, admin memakai username.</p>

      <div className="role-switch" role="group" aria-label="Pilih peran masuk">
        <button
          type="button"
          aria-pressed={role === "siswa"}
          onClick={() => gantiRole("siswa")}
          disabled={busy}
        >
          <GraduationCap size={16} aria-hidden="true" /> Siswa
        </button>
        <button
          type="button"
          aria-pressed={role === "admin"}
          onClick={() => gantiRole("admin")}
          disabled={busy}
        >
          <ShieldCheck size={16} aria-hidden="true" /> Admin
        </button>
      </div>

      {error ? (
        <p className="notice error" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}

      <form className="login-form" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="identifier">{role === "siswa" ? "NIS" : "Username"}</label>
          <input
            id="identifier"
            name="identifier"
            className="input"
            type="text"
            inputMode={role === "siswa" ? "numeric" : "text"}
            autoComplete={role === "siswa" ? "username" : "username"}
            autoCapitalize="none"
            spellCheck={false}
            placeholder={role === "siswa" ? "contoh: 1001" : "contoh: admin"}
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            maxLength={50}
            required
            autoFocus
          />
        </div>

        <div className="field">
          <label htmlFor="password">Kata sandi</label>
          <div className="password-wrap">
            <input
              id="password"
              name="password"
              className="input"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              maxLength={200}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShow((value) => !value)}
              aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              aria-pressed={show}
            >
              {show ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <button className="btn btn-primary" type="submit" disabled={busy || !identifier || !password}>
          {busy ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <LogIn size={16} aria-hidden="true" />}
          {busy ? "Memeriksa akun…" : `Masuk sebagai ${role === "siswa" ? "siswa" : "admin"}`}
        </button>
      </form>

      {showDemo && demoAccounts.length > 0 ? (
        <div className="demo-box">
          <div className="demo-title">
            <ShieldCheck size={13} aria-hidden="true" /> Akun demo — klik untuk mengisi
          </div>
          <div className="demo-grid" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            {demoAccounts.map((item) => (
              <button
                type="button"
                key={`${item.role}-${item.identifier}`}
                className="demo-item"
                onClick={() => isiDemo(item)}
                title={`Isi formulir dengan akun ${item.label}`}
              >
                <b>{item.label}</b>
                <span>{item.role === "siswa" ? `NIS ${item.identifier}` : "Username admin"}</span>
              </button>
            ))}
          </div>
          <p className="hint" style={{ margin: "9px 0 0", fontSize: 11 }}>
            Kata sandi demo tercantum di README. Ganti sebelum dipakai di produksi.
          </p>
        </div>
      ) : null}
    </div>
  );
}
