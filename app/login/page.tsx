import { redirect } from "next/navigation";
import { MessagesSquare, ShieldCheck } from "lucide-react";
import { dashboardFor, getSessionUser } from "@/lib/server/auth";
import LoginForm, { type DemoAccount } from "./LoginForm";

export const metadata = {
  title: "Masuk",
  description: "Masuk ke Laporin sebagai siswa atau admin pengelola aspirasi sarana sekolah.",
};

const DEMO_ACCOUNTS: DemoAccount[] = [
  { role: "siswa", label: "Siswa 1001", identifier: "1001", password: "Siswa#2026" },
  { role: "siswa", label: "Siswa 1002", identifier: "1002", password: "Siswa#2026" },
  { role: "siswa", label: "Siswa 1003", identifier: "1003", password: "Siswa#2026" },
  { role: "admin", label: "Admin", identifier: "admin", password: "Admin#2026" },
];

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect(dashboardFor(user.role));
  // Demo hanya tampil di development atau bila gerbang eksplisit dinyalakan.
  const showDemo = process.env.NODE_ENV !== "production" || process.env.LAPORIN_SHOW_DEMO === "1";

  return (
    <main className="login-shell">
      <section className="login-aside" aria-label="Tentang Laporin">
        <a className="login-brand" href="/login">
          <span className="brand-mark" aria-hidden="true">
            <MessagesSquare size={24} />
          </span>
          <span>
            <strong>Laporin</strong>
            <span>Lapor sarana, pantau tuntas.</span>
          </span>
        </a>

        <div>
          <h1>Sarana sekolah rusak? Laporkan, lalu pantau tindak lanjutnya.</h1>
          <p className="lead">
            Satu alur sederhana: siswa mengirim aspirasi, admin memverifikasi dan mengubah status,
            siswa membaca umpan balik. Semua tercatat rapi.
          </p>
          <ol className="login-roles">
            <li>
              <span className="num" aria-hidden="true">01</span>
              <span>
                <b>Siswa</b> Mengirim aspirasi sarana dengan kategori, lokasi, dan keterangan singkat.
                Hanya aspirasi sendiri yang terlihat.
              </span>
            </li>
            <li>
              <span className="num" aria-hidden="true">02</span>
              <span>
                <b>Admin</b> Menyaring laporan berdasarkan tanggal, bulan, siswa, kategori, dan status;
                lalu menindaklanjuti dengan umpan balik.
              </span>
            </li>
          </ol>
        </div>

        <p className="login-foot">
          <ShieldCheck size={13} aria-hidden="true" /> Sesi dilindungi cookie HttpOnly. Setiap permintaan
          diperiksa peran dan kepemilikan datanya.
        </p>
      </section>

      <section className="login-main">
        <LoginForm showDemo={showDemo} demoAccounts={showDemo ? DEMO_ACCOUNTS : []} />
      </section>
    </main>
  );
}
