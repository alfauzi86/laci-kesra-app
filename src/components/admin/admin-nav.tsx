"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconCategory,
  IconFileCheck,
  IconHistory,
  IconLayoutDashboard,
  IconPackage,
  IconReportAnalytics,
  IconRulerMeasure,
  IconSettings,
  IconShieldCheck,
  IconTruckDelivery,
  IconUsers,
  type Icon,
} from "@tabler/icons-react";
import { cn } from "@/lib/cn";
import { AdminLogoutButton } from "@/components/auth/admin-logout-button";

type AdminNavItem = {
  href: string;
  label: string;
  icon: Icon;
  exact?: boolean;
  superAdminOnly?: boolean;
};

const ITEMS: AdminNavItem[] = [
  { href: "/admin", label: "Ringkasan", icon: IconLayoutDashboard, exact: true },
  { href: "/admin/permintaan", label: "Permintaan", icon: IconFileCheck },
  { href: "/admin/barang", label: "Barang", icon: IconPackage },
  { href: "/admin/stok", label: "Stok", icon: IconTruckDelivery },
  { href: "/admin/kategori", label: "Kategori", icon: IconCategory },
  { href: "/admin/satuan", label: "Satuan", icon: IconRulerMeasure },
  { href: "/admin/pegawai", label: "Pegawai", icon: IconUsers },
  { href: "/admin/laporan", label: "Laporan", icon: IconReportAnalytics },
  { href: "/admin/audit", label: "Audit", icon: IconHistory },
  { href: "/admin/pengaturan", label: "Pengaturan", icon: IconSettings },
  { href: "/admin/akun", label: "Akun Admin", icon: IconShieldCheck, superAdminOnly: true },
];

export function AdminNav({ roleLevel }: { roleLevel?: string }) {
  const pathname = usePathname();
  const items = ITEMS.filter(
    (item) => !item.superAdminOnly || roleLevel === "SUPER_ADMIN",
  );

  return (
    <nav
      aria-label="Navigasi admin"
      className="mb-6 overflow-x-auto rounded-2xl border border-neutral-200/80 bg-surface p-1.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
    >
      <div className="flex items-center gap-1.5">
        <div className="min-w-0 flex-1 overflow-x-auto">
          <ul className="flex min-w-max items-center gap-1">
            {items.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const IconComponent = item.icon;

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15",
                      active
                        ? "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200"
                        : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900",
                    )}
                  >
                    <IconComponent
                      size={17}
                      stroke={2}
                      aria-hidden="true"
                      className={active ? "text-blue-600" : "text-neutral-400"}
                    />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="shrink-0 border-l border-neutral-200/80 pl-1.5">
          <AdminLogoutButton />
        </div>
      </div>
    </nav>
  );
}
