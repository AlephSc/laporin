import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: { default: "Laporin | Pengaduan Sarana Sekolah", template: "%s · Laporin" },
  description:
    "Aplikasi pengaduan sarana sekolah: siswa mengirim aspirasi, admin menindaklanjuti status dan umpan balik.",
  applicationName: "Laporin",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#101114",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
