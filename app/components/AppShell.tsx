import Link from "next/link";
import { MessagesSquare } from "lucide-react";
import SidebarNav from "./SidebarNav";
import LogoutButton from "./LogoutButton";
import { formatDate } from "@/lib/format";
import type { Role, SessionUser } from "@/lib/types";

const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrator",
  siswa: "Siswa",
};

export default function AppShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const initial = user.nama.trim().charAt(0).toUpperCase() || "L";
  const identity = user.role === "siswa" ? [user.nis ? `NIS ${user.nis}` : null, user.kelas].filter(Boolean).join(" · ") : "Pengelola aspirasi";
  return (
    <div className="app-shell">
      <aside className="rail">
        <Link className="brand" href={`/${user.role}`} aria-label="Laporin, kembali ke dashboard">
          <span className="brand-mark">
            <MessagesSquare size={21} aria-hidden="true" />
          </span>
          <span className="brand-text">
            <strong>Laporin</strong>
            <small>Lapor sarana, pantau tuntas.</small>
          </span>
        </Link>

        <div className="rail-label">Ruang kerja</div>
        <SidebarNav role={user.role} />

        <div className="rail-footer">
          <div className="user-chip">
            <span className="avatar" aria-hidden="true">
              {initial}
            </span>
            <div className="user-meta">
              <strong title={user.nama}>{user.nama}</strong>
              <span title={identity}>{ROLE_LABEL[user.role]} · {identity}</span>
            </div>
          </div>
          <LogoutButton />
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="topbar-context">
            <span className="live-dot" aria-hidden="true" />
            <span>Layanan pengaduan sarana aktif</span>
          </div>
          <div className="topbar-right">
            <span className={`role-chip ${user.role}`}>{ROLE_LABEL[user.role]}</span>
            <span className="date-chip">{formatDate(new Date())}</span>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
