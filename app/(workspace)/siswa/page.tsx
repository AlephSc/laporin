import Link from "next/link";
import { CheckCircle2, ClipboardList, Clock3, MessageSquarePlus, Wrench } from "lucide-react";
import { requireRole } from "@/lib/server/auth";
import { getProgres, listAspirasiSaya } from "@/lib/server/services/aspirasi";
import { listKategori } from "@/lib/server/services/kategori";
import PageHeader from "@/app/components/PageHeader";
import SummaryCards from "@/app/components/SummaryCards";
import ProgresPanel from "@/app/components/ProgresPanel";
import DataTable from "@/app/components/DataTable";
import { BadgeStatus } from "@/app/components/Badges";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Beranda Siswa" };

const STEPS = [
  { title: "Pilih kategori & lokasi", text: "Sebutkan sarana yang rusak dan di mana lokasinya." },
  { title: "Tulis keterangan singkat", text: "Maksimal 50 karakter agar mudah dibaca admin." },
  { title: "Pantau status", text: "Menunggu → Proses → Selesai, lengkap dengan umpan balik." },
];

export default async function SiswaDashboardPage() {
  const actor = await requireRole("siswa");
  const [progres, terbaru, kategori] = await Promise.all([
    getProgres(actor),
    listAspirasiSaya(actor, { limit: 5 }),
    listKategori(actor, { limit: 100 }),
  ]);

  return (
    <>
      <PageHeader
        title={`Halo, ${actor.nama.split(" ")[0]}`}
        description="Laporkan sarana sekolah yang perlu diperbaiki dan pantau tindak lanjutnya dari satu tempat."
      >
        <Link className="btn btn-primary" href="/siswa/aspirasi">
          <MessageSquarePlus size={16} aria-hidden="true" /> Ajukan aspirasi
        </Link>
      </PageHeader>

      <SummaryCards
        items={[
          {
            label: "Total aspirasi",
            value: String(progres.total),
            note: "Semua laporan Anda",
            icon: <ClipboardList size={16} aria-hidden="true" />,
          },
          {
            label: "Menunggu",
            value: String(progres.menunggu),
            note: "Belum diverifikasi admin",
            icon: <Clock3 size={16} aria-hidden="true" />,
          },
          {
            label: "Proses",
            value: String(progres.proses),
            note: "Sedang ditangani",
            icon: <Wrench size={16} aria-hidden="true" />,
          },
          {
            label: "Selesai",
            value: String(progres.selesai),
            note: `${progres.persen}% dari seluruh laporan`,
            icon: <CheckCircle2 size={16} aria-hidden="true" />,
          },
        ]}
      />

      <div className="split-grid" style={{ marginTop: 16 }}>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Progres aspirasi Anda</h2>
              <p>Perbandingan jumlah laporan per status.</p>
            </div>
            <Link className="link-action" href="/siswa/histori">
              Buka histori
            </Link>
          </div>
          <div className="panel-body">
            <ProgresPanel progres={progres} />
            {kategori.items.length === 0 ? (
              <p className="hint" style={{ marginTop: 14 }}>
                Admin belum menambahkan kategori. Hubungi admin sebelum mengirim aspirasi.
              </p>
            ) : null}
          </div>
        </section>

        <div className="stack">
          <section className="callout">
            <h2>Ada sarana yang rusak?</h2>
            <p>
              Sampaikan lewat formulir aspirasi. Laporan langsung tersimpan dengan status Menunggu dan
              hanya bisa dilihat oleh Anda dan admin.
            </p>
            <Link className="btn btn-primary" href="/siswa/aspirasi">
              <MessageSquarePlus size={16} aria-hidden="true" /> Mulai lapor
            </Link>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Cara kerjanya</h2>
                <p>Tiga langkah singkat.</p>
              </div>
            </div>
            <div className="panel-body">
              <ol className="steps">
                {STEPS.map((step, index) => (
                  <li className="step done" key={step.title}>
                    <span className="step-dot" aria-hidden="true">{index + 1}</span>
                    <div>
                      <strong>{step.title}</strong>
                      <span>{step.text}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </div>
      </div>

      <section className="panel" style={{ marginTop: 16 }}>
        <div className="panel-head">
          <div>
            <h2>Aspirasi terbaru</h2>
            <p>Lima laporan terakhir yang Anda kirim.</p>
          </div>
        </div>
        <div className="panel-body flush">
          <DataTable
            rows={terbaru.items}
            getKey={(row) => row.id_aspirasi}
            emptyTitle="Belum ada aspirasi"
            emptyDescription="Kirim laporan pertama Anda lewat tombol Ajukan aspirasi."
            columns={[
              {
                key: "id",
                label: "ID",
                render: (row) => <span className="mono">#{row.id_aspirasi}</span>,
              },
              {
                key: "sarana",
                label: "Sarana",
                render: (row) => (
                  <>
                    <strong>{row.ket_kategori}</strong>
                    <span className="sub">{row.lokasi}</span>
                  </>
                ),
              },
              {
                key: "ket",
                label: "Keterangan",
                render: (row) => <span className="clamp">{row.ket}</span>,
              },
              {
                key: "tanggal",
                label: "Dikirim",
                render: (row) => formatDateTime(row.created_at),
              },
              {
                key: "status",
                label: "Status",
                render: (row) => <BadgeStatus status={row.status} />,
              },
              {
                key: "aksi",
                label: "Aksi",
                align: "right",
                render: (row) => (
                  <Link className="link-action" href={`/siswa/aspirasi/${row.id_aspirasi}`}>
                    Detail
                  </Link>
                ),
              },
            ]}
          />
        </div>
      </section>
    </>
  );
}
