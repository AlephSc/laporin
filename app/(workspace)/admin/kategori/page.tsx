import Link from "next/link";
import { LayoutDashboard, Tags } from "lucide-react";
import { requireRole } from "@/lib/server/auth";
import { listKategori } from "@/lib/server/services/kategori";
import PageHeader from "@/app/components/PageHeader";
import CrudManager, { type CrudField } from "@/app/components/CrudManager";
import { BadgeKategori } from "@/app/components/Badges";
import type { KategoriRow } from "@/lib/types";

export const metadata = { title: "Kategori Sarana" };

const FIELDS: CrudField[] = [
  {
    name: "ket_kategori",
    label: "Nama kategori",
    required: true,
    placeholder: "contoh: Toilet",
    hint: "Maksimal 30 karakter. Nama kategori harus unik.",
    full: true,
    maxLength: 30,
  },
];

export default async function KategoriPage() {
  const actor = await requireRole("admin");
  const data = await listKategori(actor, { limit: 100 });
  const items: (KategoriRow & Record<string, unknown>)[] = data.items.map((item) => ({ ...item }));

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
        <CrudManager
          title="Daftar kategori"
          description={`${data.pagination.total} kategori tersedia. Perubahan langsung terlihat pada formulir siswa.`}
          endpoint="/api/kategori"
          idKey="id_kategori"
          items={items}
          fields={FIELDS}
          createLabel="Tambah kategori"
          labelOf={(row) => String(row.ket_kategori)}
          searchText={(row) => `${row.ket_kategori} ${row.jumlah ?? ""}`}
          emptyTitle="Belum ada kategori"
          emptyDescription="Tambahkan minimal satu kategori agar siswa dapat mengirim aspirasi."
          deleteDescription="Kategori yang sudah dipakai pada aspirasi tidak dapat dihapus. Ubah namanya bila perlu."
          columns={[
            {
              key: "nama",
              label: "Nama kategori",
              render: (row) => (
                <>
                  <strong>{row.ket_kategori}</strong>
                  <span className="sub">ID #{row.id_kategori}</span>
                </>
              ),
            },
            {
              key: "jumlah",
              label: "Dipakai",
              align: "right",
              render: (row) => (
                <span>
                  {row.jumlah ?? 0} aspirasi
                  <span className="sub">
                    {Number(row.jumlah ?? 0) === 0 ? "Belum dipakai" : "Tidak dapat dihapus"}
                  </span>
                </span>
              ),
            },
            {
              key: "status",
              label: "Status",
              render: (row) => (
                <BadgeKategori label={Number(row.jumlah ?? 0) > 0 ? "Aktif dipakai" : "Siap dipakai"} />
              ),
            },
          ]}
        />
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
