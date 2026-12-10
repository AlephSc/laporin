import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, GraduationCap, MapPin, MessageSquareText, Tag } from "lucide-react";
import { requireRole } from "@/lib/server/auth";
import { getAspirasi } from "@/lib/server/services/aspirasi";
import { parseId } from "@/lib/server/request";
import { AppError } from "@/lib/server/errors";
import PageHeader from "@/app/components/PageHeader";
import { BadgeStatus } from "@/app/components/Badges";
import StatusForm from "@/app/components/StatusForm";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Tindak Lanjut Aspirasi" };

export default async function DetailAspirasiAdminPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireRole("admin");
  let aspirasi;
  try {
    aspirasi = await getAspirasi(actor, parseId((await params).id));
  } catch (error) {
    if (error instanceof AppError) notFound();
    throw error;
  }

  return (
    <>
      <PageHeader
        title={`Aspirasi #${aspirasi.id_aspirasi}`}
        description={`Dikirim ${formatDateTime(aspirasi.created_at)} · pembaruan terakhir ${formatDateTime(aspirasi.updated_at)}.`}
      >
        <Link className="btn btn-secondary" href="/admin">
          <ArrowLeft size={16} aria-hidden="true" /> Kembali ke daftar
        </Link>
      </PageHeader>

      <div className="detail-grid">
        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Rincian aspirasi</h2>
                <p>Laporan yang dikirim siswa.</p>
              </div>
              <BadgeStatus status={aspirasi.status} />
            </div>
            <div className="panel-body">
              <dl className="detail-list">
                <div className="detail-row">
                  <dt><GraduationCap size={13} aria-hidden="true" /> Siswa</dt>
                  <dd>{aspirasi.nama} · NIS {aspirasi.nis} · {aspirasi.kelas}</dd>
                </div>
                <div className="detail-row">
                  <dt><Tag size={13} aria-hidden="true" /> Kategori</dt>
                  <dd>{aspirasi.ket_kategori}</dd>
                </div>
                <div className="detail-row">
                  <dt><MapPin size={13} aria-hidden="true" /> Lokasi</dt>
                  <dd>{aspirasi.lokasi}</dd>
                </div>
                <div className="detail-row">
                  <dt><MessageSquareText size={13} aria-hidden="true" /> Keterangan</dt>
                  <dd>{aspirasi.ket}</dd>
                </div>
                <div className="detail-row">
                  <dt><CalendarDays size={13} aria-hidden="true" /> Dikirim</dt>
                  <dd>{formatDateTime(aspirasi.created_at)}</dd>
                </div>
                <div className="detail-row">
                  <dt>Diperbarui</dt>
                  <dd>{formatDateTime(aspirasi.updated_at)}</dd>
                </div>
                <div className="detail-row">
                  <dt>ID pelaporan</dt>
                  <dd><span className="mono">#{aspirasi.id_pelaporan}</span></dd>
                </div>
              </dl>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Umpan balik untuk siswa</h2>
                <p>Umpan balik terlihat oleh pemilik aspirasi.</p>
              </div>
            </div>
            <div className="panel-body">
              {aspirasi.feedback ? (
                <div className="feedback-box">
                  {aspirasi.feedback}
                  <span className="feedback-meta">Diperbarui {formatDateTime(aspirasi.updated_at)}</span>
                </div>
              ) : (
                <div className="feedback-box empty-feedback">
                  Belum ada umpan balik. Isi kolom umpan balik saat menindaklanjuti laporan ini.
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Tindak lanjut</h2>
                <p>Ubah status dan beri umpan balik.</p>
              </div>
            </div>
            <div className="panel-body">
              <StatusForm
                key={`${aspirasi.id_aspirasi}:${aspirasi.status}:${aspirasi.feedback ?? ""}`}
                aspirasi={aspirasi}
              />
            </div>
          </section>

          <section className="callout">
            <h2>Aturan alur status</h2>
            <p>
              Status hanya dapat maju satu langkah: Menunggu → Proses → Selesai. Umpan balik wajib diisi
              sebelum status Selesai disimpan. Aturan ini juga ditegakkan oleh database dan server.
            </p>
            <Link className="btn btn-secondary" href="/admin/histori">
              Lihat histori aspirasi
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
