"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="id">
      <body>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
          <div className="panel" style={{ maxWidth: 480, padding: 24 }} role="alert">
            <div className="empty">
              <div className="empty-icon" aria-hidden="true">
                <AlertTriangle size={22} />
              </div>
              <h3>Aplikasi gagal dimuat</h3>
              <p>
                Terjadi kesalahan tak terduga. Coba muat ulang; bila tetap gagal, hubungi administrator.
                {error.digest ? <span className="sub">Kode: {error.digest}</span> : null}
              </p>
              <div style={{ marginTop: 16 }}>
                <button type="button" className="btn btn-secondary" onClick={reset}>
                  <RotateCcw size={15} aria-hidden="true" /> Coba lagi
                </button>
              </div>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
