import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin, MessageSquareText, Tag } from "lucide-react";
import { requireRole } from "@/lib/server/auth";
import { getAspirasi } from "@/lib/server/services/aspirasi";
import { parseId } from "@/lib/server/request";
import { AppError } from "@/lib/server/errors";
import PageHeader from "@/app/components/PageHeader";
import { BadgeStatus } from "@/app/components/Badges";
import { formatDateTime } from "@/lib/format";
import type { StatusAspirasi } from "@/lib/types";

export const metadata = { title: "Detail Aspirasi" };

const URUTAN: Record<StatusAspirasi, number> = { Menunggu: 0, Proses: 1, Selesai: 2 };
const LANGKAH = [
  { status: "Menunggu", text: "Laporan diterima dan menunggu verifikasi admin." },
  { status: "Proses", text: "Admin sudah memverifikasi dan sedang menindaklanjuti." },
  { status: "Selesai", text: "Perbaikan selesai; umpan balik admin tersedia." },
];

export default async function DetailAspirasiSiswaPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireRole("siswa");
  let aspirasi;
  try {
    aspirasi = await getAspirasi(actor, parseId((await params).id));
  } catch (error) {
    if (error instanceof AppError) notFound();
    throw error;
  }

  const posisi = URUTAN[aspirasi.status];

  return (
    <>
      <PageHeader
        title={`Aspirasi #${aspirasi.id_aspirasi}`}
        description={`Dikirim ${formatDateTime(aspirasi.created_at)} · pembaruan terakhir ${formatDateTime(aspirasi.updated_at)}.`}
      >
        <Link className="btn btn-secondary" href="/siswa/histori">
          <ArrowLeft size={16} aria-hidden="true" /> Kembali ke histori
        </Link>
      </PageHeader>

      <div className="detail-grid">
        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Rincian laporan</h2>
                <p>Data yang Anda kirimkan melalui formulir aspirasi.</p>
              </div>
              <BadgeStatus status={aspirasi.status} />
            </div>
            <div className="panel-body">
              <dl className="detail-list">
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
              </dl>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Umpan balik admin</h2>
                <p>Pesan tindak lanjut untuk laporan ini.</p>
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
                  Belum ada umpan balik. Admin akan mengisinya saat atau setelah aspirasi diproses.
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Perjalanan aspirasi</h2>
                <p>Tiga tahap tindak lanjut.</p>
              </div>
            </div>
            <div className="panel-body">
              <ol className="steps">
                {LANGKAH.map((langkah, index) => {
                  const kelas =
                    index < posisi || (index === posisi && aspirasi.status === "Selesai")
                      ? "done"
                      : index === posisi
                        ? "active"
                        : "";
                  return (
                    <li className={`step ${kelas}`.trim()} key={langkah.status} aria-current={kelas === "active" ? "step" : undefined}>
                      <span className="step-dot" aria-hidden="true">{index + 1}</span>
                      <div>
                        <strong>{langkah.status}{kelas === "active" ? " · sekarang" : ""}</strong>
                        <span>{langkah.text}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>

          <section className="callout">
            <h2>Ingin melapor lagi?</h2>
            <p>Satu laporan untuk satu masalah. Gunakan formulir baru bila menemukan kerusakan lain.</p>
            <Link className="btn btn-primary" href="/siswa/aspirasi">
              Ajukan aspirasi baru
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
