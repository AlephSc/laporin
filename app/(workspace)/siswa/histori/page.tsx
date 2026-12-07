import Link from "next/link";
import { MessageSquarePlus } from "lucide-react";
import { requireRole } from "@/lib/server/auth";
import { getProgres, listAspirasiSaya } from "@/lib/server/services/aspirasi";
import PageHeader from "@/app/components/PageHeader";
import ProgresPanel from "@/app/components/ProgresPanel";
import DataTable from "@/app/components/DataTable";
import Pagination from "@/app/components/Pagination";
import { BadgeStatus } from "@/app/components/Badges";
import { formatDateTime } from "@/lib/format";
import { pageNumber, type QueryParams } from "@/lib/params";

export const metadata = { title: "Histori Saya" };

export default async function HistoriSiswaPage({ searchParams }: { searchParams: Promise<QueryParams> }) {
  const actor = await requireRole("siswa");
  const params = await searchParams;
  const page = pageNumber(params);
  const [progres, data] = await Promise.all([
    getProgres(actor),
    listAspirasiSaya(actor, { page, limit: 10 }),
  ]);

  return (
    <>
      <PageHeader
        title="Histori aspirasi saya"
        description="Semua laporan Anda, terbaru di atas. Buka detail untuk membaca umpan balik admin."
      >
        <Link className="btn btn-primary" href="/siswa/aspirasi">
          <MessageSquarePlus size={16} aria-hidden="true" /> Ajukan aspirasi
        </Link>
      </PageHeader>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Progres keseluruhan</h2>
            <p>Persentase dihitung dari seluruh aspirasi milik Anda.</p>
          </div>
        </div>
        <div className="panel-body">
          <ProgresPanel progres={progres} />
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Daftar aspirasi</h2>
            <p>{data.pagination.total} laporan tercatat.</p>
          </div>
        </div>
        <div className="panel-body flush">
          <DataTable
            rows={data.items}
            getKey={(row) => row.id_aspirasi}
            minWidth={820}
            emptyTitle="Belum ada aspirasi"
            emptyDescription="Laporan yang Anda kirim akan muncul di sini, lengkap dengan status dan umpan balik."
            columns={[
              {
                key: "id",
                label: "ID",
                render: (row) => <span className="mono">#{row.id_aspirasi}</span>,
              },
              {
                key: "tanggal",
                label: "Dikirim",
                render: (row) => formatDateTime(row.created_at),
              },
              {
                key: "sarana",
                label: "Sarana & lokasi",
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
                key: "status",
                label: "Status",
                render: (row) => <BadgeStatus status={row.status} />,
              },
              {
                key: "feedback",
                label: "Umpan balik",
                render: (row) =>
                  row.feedback ? (
                    <span className="clamp">{row.feedback}</span>
                  ) : (
                    <span style={{ color: "var(--muted)" }}>—</span>
                  ),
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
        <Pagination
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          limit={data.pagination.limit}
          basePath="/siswa/histori"
        />
      </section>
    </>
  );
}
