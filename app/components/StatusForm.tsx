"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Save } from "lucide-react";
import Alert from "./Alert";
import { BadgeStatus } from "./Badges";
import type { AspirasiRow, StatusAspirasi } from "@/lib/types";

type ApiBody = { aspirasi?: AspirasiRow; error?: { message?: string } };

const NEXT: Record<StatusAspirasi, StatusAspirasi | null> = {
  Menunggu: "Proses",
  Proses: "Selesai",
  Selesai: null,
};

const HINT: Record<StatusAspirasi, string> = {
  Menunggu: "Aspirasi baru masuk. Verifikasi lokasi dan keterangan, lalu ubah status ke Proses.",
  Proses: "Sedang ditangani. Setelah perbaikan selesai, tandai Selesai dan isi umpan balik.",
  Selesai: "Aspirasi selesai. Umpan balik masih dapat diperbarui bila perlu.",
};

/** Form tindak lanjut admin: transisi status berurutan + umpan balik wajib saat Selesai. */
export default function StatusForm({
  aspirasi,
}: {
  aspirasi: Pick<AspirasiRow, "id_aspirasi" | "status" | "feedback">;
}) {
  const router = useRouter();
  const next = NEXT[aspirasi.status];
  const [target, setTarget] = useState<StatusAspirasi>(next ?? aspirasi.status);
  const [feedback, setFeedback] = useState(aspirasi.feedback ?? "");
  const [error, setError] = useState("");
  const [sukses, setSukses] = useState("");
  const [busy, setBusy] = useState(false);

  // Sinkronkan form ketika data aspirasi berubah setelah router.refresh() / navigasi.
  useEffect(() => {
    setTarget(next ?? aspirasi.status);
    setFeedback(aspirasi.feedback ?? "");
    setSukses("");
    setError("");
  }, [aspirasi.id_aspirasi, aspirasi.status, aspirasi.feedback, next]);

  async function simpan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setSukses("");

    if (target === "Selesai" && !feedback.trim()) {
      setError("Umpan balik wajib diisi sebelum menandai aspirasi Selesai.");
      return;
    }
    if (feedback.trim().length > 255) {
      setError("Umpan balik maksimal 255 karakter.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(`/api/aspirasi/${aspirasi.id_aspirasi}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Origin: window.location.origin,
        },
        body: JSON.stringify({ status: target, feedback: feedback.trim() || null }),
      });
      const body = (await response.json().catch(() => null)) as ApiBody | null;
      if (!response.ok || !body?.aspirasi) {
        throw new Error(body?.error?.message || "Perubahan gagal disimpan.");
      }
      const saved = body.aspirasi;
      setSukses(
        saved.status === aspirasi.status && (saved.feedback ?? "") === (aspirasi.feedback ?? "")
          ? "Perubahan tersimpan."
          : saved.status === aspirasi.status
            ? "Umpan balik tersimpan."
            : `Status diubah menjadi ${saved.status}.`,
      );
      setFeedback(saved.feedback ?? "");
      setTarget(saved.status);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Perubahan gagal disimpan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={simpan} noValidate>
      {sukses ? <Alert tone="success">{sukses}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="status-current">
        <span className="hint">Status saat ini</span>
        <BadgeStatus status={aspirasi.status} />
      </div>
      <p className="hint" style={{ marginTop: 8 }}>{HINT[aspirasi.status]}</p>

      <div className="form-grid" style={{ marginTop: 14 }}>
        <div className="field full">
          <label htmlFor="status-berikut">Status berikutnya</label>
          {next ? (
            <select
              id="status-berikut"
              className="select"
              value={target}
              onChange={(event) => setTarget(event.target.value as StatusAspirasi)}
            >
              <option value={aspirasi.status}>{aspirasi.status} (tetap — simpan umpan balik saja)</option>
              <option value={next}>{next}</option>
            </select>
          ) : (
            <input id="status-berikut" className="input" value="Selesai — tidak ada transisi berikutnya" readOnly />
          )}
          <span className="hint">Alur wajib: Menunggu → Proses → Selesai. Tidak dapat melompat atau kembali.</span>
        </div>

        <div className="field full">
          <label htmlFor="feedback">
            Umpan balik admin {target === "Selesai" ? <span aria-hidden="true">*</span> : null}
          </label>
          <textarea
            id="feedback"
            className="textarea"
            value={feedback}
            onChange={(event) => setFeedback(event.target.value)}
            placeholder="contoh: Proyektor sudah diganti dan diuji pada 7 Desember."
            maxLength={255}
            aria-describedby="feedback-hint feedback-count"
            aria-invalid={target === "Selesai" && !feedback.trim()}
          />
          <div className="field-foot">
            <span className="hint" id="feedback-hint">
              Wajib saat status Selesai. Terlihat oleh siswa pemilik aspirasi.
            </span>
            <span className="char-count" id="feedback-count">{feedback.length}/255</span>
          </div>
        </div>
      </div>

      <div className="form-actions">
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
          {busy ? "Menyimpan…" : next ? `Simpan & ubah ke ${next}` : "Simpan umpan balik"}
        </button>
      </div>
    </form>
  );
}
