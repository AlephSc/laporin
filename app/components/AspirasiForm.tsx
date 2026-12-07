"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, LoaderCircle, Send } from "lucide-react";
import Alert from "./Alert";
import type { AspirasiRow, KategoriRow } from "@/lib/types";

type ApiBody = { aspirasi?: AspirasiRow; error?: { message?: string } };

export default function AspirasiForm({ kategori }: { kategori: KategoriRow[] }) {
  const [idKategori, setIdKategori] = useState("");
  const [lokasi, setLokasi] = useState("");
  const [ket, setKet] = useState("");
  const [error, setError] = useState("");
  const [sukses, setSukses] = useState<AspirasiRow | null>(null);
  const [busy, setBusy] = useState(false);

  async function kirim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");

    const lokasiBersih = lokasi.trim();
    const ketBersih = ket.trim();
    if (!idKategori) return setError("Pilih kategori sarana terlebih dahulu.");
    if (!lokasiBersih) return setError("Lokasi wajib diisi.");
    if (lokasiBersih.length > 50) return setError("Lokasi maksimal 50 karakter.");
    if (!ketBersih) return setError("Keterangan wajib diisi.");
    if (ketBersih.length > 50) return setError("Keterangan maksimal 50 karakter.");

    setBusy(true);
    try {
      const response = await fetch("/api/aspirasi", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: window.location.origin,
        },
        body: JSON.stringify({
          id_kategori: Number(idKategori),
          lokasi: lokasiBersih,
          ket: ketBersih,
        }),
      });
      const body = (await response.json().catch(() => null)) as ApiBody | null;
      if (!response.ok || !body?.aspirasi) {
        throw new Error(body?.error?.message || "Aspirasi gagal dikirim. Coba lagi.");
      }
      setSukses(body.aspirasi);
      setIdKategori("");
      setLokasi("");
      setKet("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Aspirasi gagal dikirim. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      {sukses ? (
        <Alert tone="success">
          <strong>Aspirasi #{sukses.id_aspirasi} terkirim.</strong> Status awal <b>Menunggu</b>. Pantau
          tindak lanjutnya di{" "}
          <Link className="link-action" href="/siswa/histori">
            histori saya
          </Link>{" "}
          atau{" "}
          <Link className="link-action" href={`/siswa/aspirasi/${sukses.id_aspirasi}`}>
            buka detail
          </Link>
          .
        </Alert>
      ) : null}

      {error ? <Alert tone="error">{error}</Alert> : null}

      <form onSubmit={kirim} noValidate>
        <div className="form-grid">
          <div className="field full">
            <label htmlFor="id_kategori">Kategori sarana <span aria-hidden="true">*</span></label>
            <select
              id="id_kategori"
              className="select"
              value={idKategori}
              onChange={(event) => setIdKategori(event.target.value)}
              required
            >
              <option value="">— Pilih kategori —</option>
              {kategori.map((item) => (
                <option key={item.id_kategori} value={item.id_kategori}>
                  {item.ket_kategori}
                </option>
              ))}
            </select>
            <span className="hint">Kategori dikelola admin. Pilih yang paling mendekati kerusakan.</span>
          </div>

          <div className="field full">
            <label htmlFor="lokasi">Lokasi <span aria-hidden="true">*</span></label>
            <input
              id="lokasi"
              className="input"
              type="text"
              value={lokasi}
              onChange={(event) => setLokasi(event.target.value)}
              placeholder="contoh: Toilet lantai 2"
              maxLength={50}
              required
              aria-describedby="lokasi-hint lokasi-count"
              aria-invalid={lokasi.length > 50}
            />
            <div className="field-foot">
              <span className="hint" id="lokasi-hint">Maksimal 50 karakter.</span>
              <span className="char-count" id="lokasi-count">{lokasi.length}/50</span>
            </div>
          </div>

          <div className="field full">
            <label htmlFor="ket">Keterangan kerusakan <span aria-hidden="true">*</span></label>
            <textarea
              id="ket"
              className="textarea"
              value={ket}
              onChange={(event) => setKet(event.target.value)}
              placeholder="contoh: Air keran mati sejak kemarin"
              maxLength={50}
              required
              aria-describedby="ket-hint ket-count"
              aria-invalid={ket.length > 50}
            />
            <div className="field-foot">
              <span className="hint" id="ket-hint">Tulis singkat dan jelas, maksimal 50 karakter.</span>
              <span className="char-count" id="ket-count">{ket.length}/50</span>
            </div>
          </div>
        </div>

        <div className="notice info" role="status" style={{ marginTop: 16, marginBottom: 0 }}>
          Laporan disimpan sebagai dua catatan (input aspirasi dan aspirasi) dalam satu transaksi. Status awal
          selalu <b>Menunggu</b>.
        </div>

        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
            {busy ? "Mengirim…" : "Kirim aspirasi"}
          </button>
        </div>
      </form>

      {!sukses && !error ? (
        <p className="hint" style={{ display: "flex", alignItems: "center", gap: 6, margin: 0 }}>
          <CheckCircle2 size={14} aria-hidden="true" /> Anda dapat mengirim lebih dari satu aspirasi.
        </p>
      ) : null}
    </div>
  );
}
