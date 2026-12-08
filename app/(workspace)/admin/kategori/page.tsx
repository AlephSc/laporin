import Link from "next/link";
import { LayoutDashboard, Tags } from "lucide-react";
import { requireRole } from "@/lib/server/auth";
import { listKategori } from "@/lib/server/services/kategori";
import PageHeader from "@/app/components/PageHeader";
import KategoriManager from "./KategoriManager";

export const metadata = { title: "Kategori Sarana" };

export default async function KategoriPage() {
  const actor = await requireRole("admin");
  const data = await listKategori(actor, { limit: 100 });

  return (
    <>
      <PageHeader
        title="Kategori sarana"
        description="Kelola pilihan kategori yang dipakai siswa saat mengirim aspirasi. Kategori yang sudah dipakai tidak dapat dihapus."
      >
        <Link className="btn btn-secondary" href="/admin">
          <LayoutDashboard size={16} aria-hidden="true" /> Dashboard
        </Link>
        <Link className="btn btn-primary" href="/admin/histori">
          Daftar histori
        </Link>
      </PageHeader>

      <div id="kategori">
        <KategoriManager items={data.items} />
      </div>

      <section className="panel" style={{ marginTop: 16 }}>
        <div className="panel-head">
          <div>
            <h2>Catatan pengelolaan</h2>
            <p>Jaga daftar kategori tetap singkat dan mudah dipahami siswa.</p>
          </div>
          <Tags size={17} aria-hidden="true" style={{ color: "var(--muted)" }} />
        </div>
        <div className="panel-body">
          <ul className="feed">
            <li>
              <span className="feed-dot" aria-hidden="true" />
              <div>
                <strong>Gunakan nama yang konkret</strong>
                <span>Contoh: Toilet, Proyektor, Kursi/Meja, Ruang Kelas.</span>
              </div>
            </li>
            <li>
              <span className="feed-dot" aria-hidden="true" />
              <div>
                <strong>Hindari duplikat</strong>
                <span>Nama kategori dijaga unik oleh database; kesalahan akan ditampilkan di formulir.</span>
              </div>
            </li>
            <li>
              <span className="feed-dot" aria-hidden="true" />
              <div>
                <strong>Hapus hanya yang belum dipakai</strong>
                <span>Riwayat aspirasi tidak boleh kehilangan kategorinya.</span>
              </div>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
