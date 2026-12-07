export type Role = "admin" | "siswa";
export type StatusAspirasi = "Menunggu" | "Proses" | "Selesai";

export type SessionUser = {
  id: number;
  nama: string;
  username: string;
  role: Role;
  nis: number | null;
  kelas: string | null;
};

export type KategoriRow = {
  id_kategori: number;
  ket_kategori: string;
  jumlah?: number;
};

export type AspirasiRow = {
  id_aspirasi: number;
  id_pelaporan: number;
  nis: number;
  nama: string;
  kelas: string;
  id_kategori: number;
  ket_kategori: string;
  lokasi: string;
  ket: string;
  status: StatusAspirasi;
  feedback: string | null;
  created_at: string;
  updated_at: string;
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type AspirasiList = {
  items: AspirasiRow[];
  pagination: Pagination;
};

export type ProgresAspirasi = {
  total: number;
  menunggu: number;
  proses: number;
  selesai: number;
  persen: number;
};

export type SiswaRingkas = {
  nis: number;
  nama: string;
  kelas: string;
};
