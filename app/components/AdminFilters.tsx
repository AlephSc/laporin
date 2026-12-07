import Link from "next/link";
import { Filter, RotateCcw } from "lucide-react";
import { todayJakarta } from "@/lib/format";
import type { KategoriRow } from "@/lib/types";

export type FilterValues = {
  dari?: string;
  sampai?: string;
  bulan?: string;
  siswa?: string;
  kategori?: string;
  status?: string;
  limit?: string;
};

/**
 * Filter server-side untuk daftar aspirasi admin.
 * Empat filter wajib (tanggal, bulan, siswa, kategori) plus status.
 */
export default function AdminFilters({
  values = {},
  kategori,
  basePath,
}: {
  values?: FilterValues;
  kategori: KategoriRow[];
  basePath: string;
}) {
  const bulanIni = todayJakarta().slice(0, 7);
  return (
    <form className="filter-bar" method="get" action={basePath} aria-label="Filter aspirasi">
      <div className="field">
        <label htmlFor="filter-dari">Dari tanggal</label>
        <input
          id="filter-dari"
          className="input"
          type="date"
          name="dari"
          defaultValue={values.dari ?? ""}
          max={values.sampai || undefined}
        />
      </div>
      <div className="field">
        <label htmlFor="filter-sampai">Sampai tanggal</label>
        <input
          id="filter-sampai"
          className="input"
          type="date"
          name="sampai"
          defaultValue={values.sampai ?? ""}
          min={values.dari || undefined}
        />
      </div>
      <div className="field">
        <label htmlFor="filter-bulan">Bulan</label>
        <input
          id="filter-bulan"
          className="input"
          type="month"
          name="bulan"
          defaultValue={values.bulan ?? ""}
        />
      </div>
      <div className="field">
        <label htmlFor="filter-siswa">NIS / nama siswa</label>
        <input
          id="filter-siswa"
          className="input"
          type="search"
          name="siswa"
          placeholder="contoh: 1001 atau Alya"
          defaultValue={values.siswa ?? ""}
          maxLength={50}
        />
      </div>
      <div className="field">
        <label htmlFor="filter-kategori">Kategori</label>
        <select id="filter-kategori" className="select" name="kategori" defaultValue={values.kategori ?? ""}>
          <option value="">Semua kategori</option>
          {kategori.map((item) => (
            <option key={item.id_kategori} value={item.id_kategori}>
              {item.ket_kategori}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="filter-status">Status</label>
        <select id="filter-status" className="select" name="status" defaultValue={values.status ?? ""}>
          <option value="">Semua status</option>
          <option value="Menunggu">Menunggu</option>
          <option value="Proses">Proses</option>
          <option value="Selesai">Selesai</option>
        </select>
      </div>
      <input type="hidden" name="limit" value={values.limit || "10"} />
      <div className="filter-actions">
        <button className="btn btn-primary" type="submit">
          <Filter size={16} aria-hidden="true" /> Terapkan
        </button>
        <Link className="btn btn-secondary" href={basePath}>
          <RotateCcw size={16} aria-hidden="true" /> Reset
        </Link>
      </div>
      <p className="filter-note">
        Filter dapat dikombinasikan. Isi tanggal atau bulan, bukan keduanya, bila ingin rentang yang lebih luas.
        <span style={{ marginLeft: 6 }}>
          <Link className="link-action" href={`${basePath}?bulan=${bulanIni}`}>
            Bulan ini
          </Link>
        </span>
      </p>
    </form>
  );
}
