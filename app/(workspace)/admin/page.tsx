import Link from "next/link";
import { CheckCircle2, Clock3, ClipboardList, Tags, Wrench } from "lucide-react";
import { requireRole } from "@/lib/server/auth";
import { getStatistikAdmin, listAspirasi } from "@/lib/server/services/aspirasi";
import { listKategori } from "@/lib/server/services/kategori";
import { AppError } from "@/lib/server/errors";
import PageHeader from "@/app/components/PageHeader";
import SummaryCards from "@/app/components/SummaryCards";
import AdminFilters from "@/app/components/AdminFilters";
import DataTable from "@/app/components/DataTable";
import Pagination from "@/app/components/Pagination";
import Alert from "@/app/components/Alert";
import { BadgeStatus } from "@/app/components/Badges";
import { formatDateTime } from "@/lib/format";
import { compact, firstParam, pageNumber, type QueryParams } from "@/lib/params";
import type { AspirasiList } from "@/lib/types";

export const metadata = { title: "Dashboard Admin" };

export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<QueryParams> }) {
  const actor = await requireRole("admin");
  const params = await searchParams;

  const values = {
    dari: firstParam(params, "dari"),
    sampai: firstParam(params, "sampai"),
    bulan: firstParam(params, "bulan"),
    siswa: firstParam(params, "siswa"),
    kategori: firstParam(params, "kategori"),
    status: firstParam(params, "status"),
    limit: "10",
  };
  const filters = compact(values);
  const page = pageNumber(params);

  const [statistik, kategori] = await Promise.all([
    getStatistikAdmin(actor),
    listKategori(actor, { limit: 100 }),
  ]);

  let data: AspirasiList = {
    items: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
  };
  let filterError = "";
  try {
    data = await listAspirasi(actor, { ...filters, page, limit: 10 });
  } catch (error) {
    if (error instanceof AppError) filterError = error.message;
    else throw error;
  }

  return (
    <>
      <PageHeader
        title={`Selamat datang, ${actor.nama}`}
        description="Tinjau seluruh aspirasi siswa, saring berdasarkan waktu/siswa/kategori, lalu tindak lanjuti statusnya."
      >
        <Link className="btn btn-secondary" href="/admin/kategori">
          <Tags size={16} aria-hidden="true" /> Kelola kategori
        </Link>
        <Link className="btn btn-primary" href="/admin/histori">
          <ClipboardList size={16} aria-hidden="true" /> Histori
        </Link>
      </PageHeader>

      <SummaryCards
        items={[
          {
            label: "Total aspirasi",
            value: String(statistik.total),
            note: "Seluruh laporan masuk",
            icon: <ClipboardList size={16} aria-hidden="true" />,
          },
          {
            label: "Menunggu",
            value: String(statistik.menunggu),
            note: "Perlu diverifikasi",
            icon: <Clock3 size={16} aria-hidden="true" />,
          },
          {
            label: "Proses",
            value: String(statistik.proses),
            note: "Sedang ditangani",
            icon: <Wrench size={16} aria-hidden="true" />,
          },
          {
            label: "Selesai",
            value: String(statistik.selesai),
            note: `${statistik.persen}% tingkat penyelesaian`,
            icon: <CheckCircle2 size={16} aria-hidden="true" />,
          },
        ]}
      />

      <div className="section-title">
        <div>
          <h2>Daftar aspirasi</h2>
          <p>Saring laporan dengan salah satu atau kombinasi filter di bawah.</p>
        </div>
      </div>

      {filterError ? <Alert tone="error">{filterError}</Alert> : null}

      <AdminFilters values={values} kategori={kategori.items} basePath="/admin" />

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Hasil pencarian</h2>
            <p>{data.pagination.total} aspirasi cocok dengan filter aktif.</p>
          </div>
        </div>
        <div className="panel-body flush">
          <DataTable
            rows={data.items}
            getKey={(row) => row.id_aspirasi}
            minWidth={680}
            emptyTitle={filterError ? "Filter tidak valid" : "Tidak ada aspirasi"}
            emptyDescription={
              filterError
                ? "Perbaiki rentang tanggal lalu terapkan kembali."
                : "Ubah atau reset filter untuk melihat laporan lain."
            }
            columns={[
              {
                key: "id",
                label: "ID",
                render: (row) => <span className="mono">#{row.id_aspirasi}</span>,
              },
              {
                key: "siswa",
                label: "Siswa",
                render: (row) => (
                  <>
                    <strong>{row.nama}</strong>
                    <span className="sub">NIS {row.nis} · {row.kelas}</span>
                  </>
                ),
              },
              {
                key: "kategori",
                label: "Kategori",
                render: (row) => row.ket_kategori,
              },
              {
                key: "laporan",
                label: "Laporan",
                render: (row) => (
                  <>
                    <span className="clamp">{row.ket}</span>
                    <span className="sub">{row.lokasi}</span>
                  </>
                ),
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
                key: "feedback",
                label: "Umpan balik",
                render: (row) =>
                  row.feedback ? <span className="clamp">{row.feedback}</span> : <span style={{ color: "var(--muted)" }}>—</span>,
              },
              {
                key: "aksi",
                label: "Aksi",
                align: "right",
                render: (row) => (
                  <Link className="link-action" href={`/admin/aspirasi/${row.id_aspirasi}`}>
                    Tindak lanjut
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
          basePath="/admin"
          params={filters}
        />
      </section>
    </>
  );
}
