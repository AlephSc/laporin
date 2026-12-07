import Link from "next/link";
import { ArrowLeft, History } from "lucide-react";
import { requireRole } from "@/lib/server/auth";
import { listAspirasi } from "@/lib/server/services/aspirasi";
import { listKategori } from "@/lib/server/services/kategori";
import { AppError } from "@/lib/server/errors";
import PageHeader from "@/app/components/PageHeader";
import AdminFilters from "@/app/components/AdminFilters";
import DataTable from "@/app/components/DataTable";
import Pagination from "@/app/components/Pagination";
import Alert from "@/app/components/Alert";
import { BadgeStatus } from "@/app/components/Badges";
import { formatDateTime } from "@/lib/format";
import { compact, firstParam, pageNumber, type QueryParams } from "@/lib/params";
import type { AspirasiList } from "@/lib/types";

export const metadata = { title: "Histori Aspirasi" };

export default async function HistoriAdminPage({ searchParams }: { searchParams: Promise<QueryParams> }) {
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

  const kategori = await listKategori(actor, { limit: 100 });
  let data: AspirasiList = {
    items: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
  };
  let filterError = "";
  try {
    data = await listAspirasi(actor, { ...filters, urut: "diperbarui", page, limit: 10 });
  } catch (error) {
    if (error instanceof AppError) filterError = error.message;
    else throw error;
  }

  return (
    <>
      <PageHeader
        title="Histori aspirasi"
        description="Jejak seluruh aspirasi diurutkan dari pembaruan terakhir. Gunakan filter untuk menelusuri tindak lanjut."
      >
        <Link className="btn btn-secondary" href="/admin">
          <ArrowLeft size={16} aria-hidden="true" /> Dashboard
        </Link>
        <Link className="btn btn-primary" href="/admin/kategori">
          <History size={16} aria-hidden="true" /> Kategori
        </Link>
      </PageHeader>

      {filterError ? <Alert tone="error">{filterError}</Alert> : null}

      <AdminFilters values={values} kategori={kategori.items} basePath="/admin/histori" />

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Riwayat pembaruan</h2>
            <p>{data.pagination.total} aspirasi · urut pembaruan terbaru.</p>
          </div>
        </div>
        <div className="panel-body flush">
          <DataTable
            rows={data.items}
            getKey={(row) => row.id_aspirasi}
            minWidth={980}
            emptyTitle={filterError ? "Filter tidak valid" : "Belum ada riwayat"}
            emptyDescription={
              filterError
                ? "Perbaiki rentang tanggal lalu terapkan kembali."
                : "Aspirasi akan muncul di sini setelah ada laporan masuk."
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
                key: "sarana",
                label: "Sarana",
                render: (row) => (
                  <>
                    <span>{row.ket_kategori}</span>
                    <span className="sub">{row.lokasi}</span>
                  </>
                ),
              },
              {
                key: "status",
                label: "Status",
                render: (row) => <BadgeStatus status={row.status} />,
              },
              {
                key: "dibuat",
                label: "Dikirim",
                render: (row) => formatDateTime(row.created_at),
              },
              {
                key: "diperbarui",
                label: "Diperbarui",
                render: (row) => formatDateTime(row.updated_at),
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
                    Buka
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
          basePath="/admin/histori"
          params={filters}
        />
      </section>
    </>
  );
}
