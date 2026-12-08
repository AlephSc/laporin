"use client";

import { BadgeKategori } from "@/app/components/Badges";
import CrudManager, { type CrudField } from "@/app/components/CrudManager";
import type { KategoriRow } from "@/lib/types";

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

type Props = {
  items: KategoriRow[];
};

/** Wrapper client untuk CRUD kategori (fungsi render kolom tidak boleh dikirim dari Server Component). */
export default function KategoriManager({ items }: Props) {
  const rows: (KategoriRow & Record<string, unknown>)[] = items.map((item) => ({ ...item }));

  return (
    <CrudManager
      title="Daftar kategori"
      description={`${rows.length} kategori tersedia. Perubahan langsung terlihat pada formulir siswa.`}
      endpoint="/api/kategori"
      idKey="id_kategori"
      items={rows}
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
              <strong>{String(row.ket_kategori)}</strong>
              <span className="sub">ID #{String(row.id_kategori)}</span>
            </>
          ),
        },
        {
          key: "jumlah",
          label: "Dipakai",
          align: "right",
          render: (row) => (
            <span>
              {Number(row.jumlah ?? 0)} aspirasi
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
  );
}
