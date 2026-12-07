import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Params = Record<string, string | number | undefined>;

/** Navigasi halaman berbasis tautan agar filter tetap terbawa dan bisa di-bookmark. */
export default function Pagination({
  page,
  totalPages,
  total,
  limit,
  basePath,
  params = {},
}: {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  basePath: string;
  params?: Params;
}) {
  function href(target: number) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== "") search.set(key, String(value));
    }
    search.set("page", String(target));
    return `${basePath}?${search.toString()}`;
  }

  const awal = total === 0 ? 0 : (page - 1) * limit + 1;
  const akhir = Math.min(total, page * limit);

  return (
    <nav className="pagination" aria-label="Navigasi halaman">
      <span>
        Menampilkan {awal}–{akhir} dari {total} data · halaman {page} / {Math.max(1, totalPages)}
      </span>
      <div style={{ display: "flex", gap: 8 }}>
        {page > 1 ? (
          <Link className="btn btn-secondary btn-sm" href={href(page - 1)} rel="prev">
            <ChevronLeft size={15} aria-hidden="true" /> Sebelumnya
          </Link>
        ) : (
          <span className="btn btn-secondary btn-sm" aria-disabled="true" style={{ opacity: 0.5 }}>
            <ChevronLeft size={15} aria-hidden="true" /> Sebelumnya
          </span>
        )}
        {page < totalPages ? (
          <Link className="btn btn-secondary btn-sm" href={href(page + 1)} rel="next">
            Berikutnya <ChevronRight size={15} aria-hidden="true" />
          </Link>
        ) : (
          <span className="btn btn-secondary btn-sm" aria-disabled="true" style={{ opacity: 0.5 }}>
            Berikutnya <ChevronRight size={15} aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  );
}
