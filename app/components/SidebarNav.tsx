"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { History, LayoutDashboard, MessageSquarePlus, Tags } from "lucide-react";
import type { Role } from "@/lib/types";

type Item = { href: string; label: string; icon: typeof LayoutDashboard };

const NAV: Record<Role, Item[]> = {
  siswa: [
    { href: "/siswa", label: "Beranda", icon: LayoutDashboard },
    { href: "/siswa/aspirasi", label: "Ajukan Aspirasi", icon: MessageSquarePlus },
    { href: "/siswa/histori", label: "Histori Saya", icon: History },
  ],
  admin: [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/histori", label: "Histori Aspirasi", icon: History },
    { href: "/admin/kategori", label: "Kategori", icon: Tags },
  ],
};

export default function SidebarNav({ role }: { role: Role }) {
  const pathname = usePathname();
  return (
    <nav className="rail-nav" aria-label="Navigasi utama">
      {NAV[role].map((item) => {
        // /siswa/aspirasi/[id] tetap dianggap bagian dari menu "Ajukan Aspirasi".
        const active =
          item.href === `/${role}`
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link key={item.href} href={item.href} className="nav-link" aria-current={active ? "page" : undefined}>
            <Icon size={17} aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
