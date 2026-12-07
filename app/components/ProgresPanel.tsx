import type { ProgresAspirasi } from "@/lib/types";

const ROWS = [
  { key: "menunggu", label: "Menunggu", color: "var(--warn)" },
  { key: "proses", label: "Proses", color: "var(--accent)" },
  { key: "selesai", label: "Selesai", color: "var(--ok)" },
] as const;

/** Ringkasan progres aspirasi: angka, persentase, dan progress bar per status. */
export default function ProgresPanel({ progres }: { progres: ProgresAspirasi }) {
  return (
    <div className="progress-panel">
      <div className="progress-hero">
        <div>
          <span className="progress-kicker">Penyelesaian</span>
          <strong className="progress-value">{progres.persen}%</strong>
        </div>
        <p>
          {progres.selesai} dari {progres.total} aspirasi sudah selesai. Persentase dihitung dari seluruh
          aspirasi yang Anda kirim.
        </p>
      </div>

      <div className="progress-list">
        {ROWS.map((row) => {
          const jumlah = progres[row.key];
          const persen = progres.total ? Math.round((jumlah / progres.total) * 100) : 0;
          return (
            <div className="progress-row" key={row.key}>
              <div className="progress-head">
                <span>{row.label}</span>
                <span className="progress-count">
                  {jumlah} <span>({persen}%)</span>
                </span>
              </div>
              <div
                className="meter"
                role="progressbar"
                aria-label={`${row.label}: ${jumlah} dari ${progres.total} aspirasi`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={persen}
              >
                <span style={{ width: `${persen}%`, background: row.color }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
