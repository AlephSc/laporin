import Link from "next/link";
import { Info, MessageSquarePlus, ShieldCheck } from "lucide-react";
import { requireRole } from "@/lib/server/auth";
import { listKategori } from "@/lib/server/services/kategori";
import PageHeader from "@/app/components/PageHeader";
import AspirasiForm from "@/app/components/AspirasiForm";
import Alert from "@/app/components/Alert";

export const metadata = { title: "Ajukan Aspirasi" };

export default async function AjukanAspirasiPage() {
  const actor = await requireRole("siswa");
  const kategori = await listKategori(actor, { limit: 100 });

  return (
    <>
      <PageHeader
        title="Ajukan aspirasi"
        description="Isi data kerusakan sarana. Laporan masuk dengan status Menunggu dan langsung tercatat atas nama Anda."
      >
        <Link className="btn btn-secondary" href="/siswa/histori">
          Lihat histori
        </Link>
      </PageHeader>

      {kategori.items.length === 0 ? (
        <Alert tone="warn">
          Admin belum menyiapkan kategori sarana. Hubungi administrator sebelum mengirim aspirasi.
        </Alert>
      ) : null}

      <div className="split-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Formulir aspirasi</h2>
              <p>Kolom bertanda * wajib diisi. Lokasi dan keterangan masing-masing maksimal 50 karakter.</p>
            </div>
            <MessageSquarePlus size={17} aria-hidden="true" style={{ color: "var(--muted)" }} />
          </div>
          <div className="panel-body">
            <AspirasiForm kategori={kategori.items} />
          </div>
        </section>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Sebelum mengirim</h2>
                <p>Bantu admin menemukan lokasi dengan tepat.</p>
              </div>
            </div>
            <div className="panel-body">
              <ul className="feed">
                <li>
                  <span className="feed-dot" aria-hidden="true" />
                  <div>
                    <strong>Sebutkan lokasi spesifik</strong>
                    <span>Contoh: Toilet lantai 2, Ruang 12B, Lab Komputer 1.</span>
                  </div>
                </li>
                <li>
                  <span className="feed-dot" aria-hidden="true" />
                  <div>
                    <strong>Tulis masalahnya, bukan solusinya</strong>
                    <span>Contoh: Air keran mati sejak kemarin.</span>
                  </div>
                </li>
                <li>
                  <span className="feed-dot" aria-hidden="true" />
                  <div>
                    <strong>Satu laporan untuk satu masalah</strong>
                    <span>Kirim ulang bila ada kerusakan lain di lokasi berbeda.</span>
                  </div>
                </li>
              </ul>
            </div>
          </section>

          <section className="callout">
            <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <ShieldCheck size={16} aria-hidden="true" /> Privasi terjaga
            </h2>
            <p>
              Aspirasi hanya dapat dibaca oleh Anda dan admin. Siswa lain tidak dapat membuka detail
              maupun daftar laporan Anda.
            </p>
            <Link className="btn btn-secondary" href="/siswa">
              <Info size={16} aria-hidden="true" /> Kembali ke beranda
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
