export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly headers: Record<string, string> = {},
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function isPgError(error: unknown): error is { code: string; constraint?: string; detail?: string } {
  return !!error && typeof error === "object" && "code" in error && typeof (error as { code?: unknown }).code === "string";
}

/** Terjemahkan pelanggaran constraint PostgreSQL menjadi pesan Indonesia. */
export function mapDbError(error: unknown): AppError | null {
  if (!isPgError(error)) return null;
  if (error.code === "23505") {
    if (error.constraint?.includes("username")) return new AppError(409, "DUPLIKAT", "Username sudah digunakan.");
    if (error.constraint?.includes("ket_kategori")) return new AppError(409, "DUPLIKAT", "Nama kategori sudah ada.");
    if (error.constraint?.includes("id_pelaporan")) return new AppError(409, "DUPLIKAT", "Aspirasi untuk laporan ini sudah ada.");
    return new AppError(409, "DUPLIKAT", "Data yang sama sudah ada.");
  }
  if (error.code === "23503") {
    return new AppError(409, "MASIH_DIPAKAI", "Data ini masih dipakai aspirasi lain sehingga tidak dapat dihapus.");
  }
  if (error.code === "23514" || error.code === "23502") {
    return new AppError(400, "DATA_TIDAK_VALID", "Data tidak memenuhi aturan database. Periksa kembali isian Anda.");
  }
  return null;
}
