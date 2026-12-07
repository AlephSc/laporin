"use client";

import { useEffect, useRef } from "react";
import { ArrowRightLeft, LoaderCircle, Trash2 } from "lucide-react";

/**
 * Dialog konfirmasi berbasis alertdialog.
 * Aksi destruktif (default) memfokuskan tombol Batal; aksi non-destruktif
 * boleh memfokuskan tombol konfirmasi.
 */
export default function ModalKonfirmasiHapus({
  open,
  title = "Hapus data ini?",
  description,
  target,
  busy = false,
  tone = "danger",
  confirmLabel = "Ya, hapus",
  busyLabel = "Menghapus…",
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title?: string;
  description?: string;
  target?: string;
  busy?: boolean;
  tone?: "danger" | "primary";
  confirmLabel?: string;
  busyLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    if (tone === "danger") cancelRef.current?.focus();
    else confirmRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) onCancel();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel, tone]);

  if (!open) return null;

  const Icon = tone === "danger" ? Trash2 : ArrowRightLeft;

  return (
    <div className="overlay" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) onCancel();
    }}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-desc">
        <h2 id="confirm-title">{title}</h2>
        <p id="confirm-desc">
          {description ?? (tone === "danger" ? "Tindakan ini permanen dan tidak dapat dibatalkan." : "Pastikan data sudah benar sebelum melanjutkan.")}
          {target ? (
            <>
              {" "}Data: <span className="target">{target}</span>.
            </>
          ) : null}
        </p>
        <div className="dialog-actions">
          <button ref={cancelRef} type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
            Batal
          </button>
          <button
            ref={confirmRef}
            type="button"
            className={tone === "danger" ? "btn btn-danger" : "btn btn-primary"}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Icon size={16} aria-hidden="true" />}
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
