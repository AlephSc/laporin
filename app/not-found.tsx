import Link from "next/link";
import { MessageSquareWarning } from "lucide-react";

export default function NotFound() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ textAlign: "center", maxWidth: 420 }}>
        <div className="brand-mark" style={{ margin: "0 auto 16px" }} aria-hidden="true">
          <MessageSquareWarning size={22} />
        </div>
        <h1 style={{ fontSize: 28, letterSpacing: "-0.03em", marginBottom: 8 }}>Halaman tidak ditemukan</h1>
        <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 20 }}>
          Alamat ini tidak tersedia, sudah dipindahkan, atau bukan aspirasi milik Anda.
        </p>
        <Link className="btn btn-primary" href="/">
          Kembali ke dashboard
        </Link>
      </div>
    </main>
  );
}
