import type { StatusAspirasi } from "@/lib/types";

const TONE: Record<StatusAspirasi, string> = {
  Menunggu: "warn",
  Proses: "info",
  Selesai: "ok",
};

export function BadgeStatus({ status }: { status: StatusAspirasi }) {
  return (
    <span className={`badge ${TONE[status]}`}>
      <span className="dot" aria-hidden="true" />
      {status}
    </span>
  );
}

export function BadgeKategori({ label }: { label: string }) {
  return <span className="badge">{label}</span>;
}

export function PunyaFeedbackBadge({ ada }: { ada: boolean }) {
  return <span className={`badge ${ada ? "ok" : ""}`}>{ada ? "Ada umpan balik" : "Belum ada"}</span>;
}
