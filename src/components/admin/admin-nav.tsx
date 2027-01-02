"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Drawer } from "@idds/react";
import {
  IconCategory,
  IconChevronDown,
  IconFileCheck,
  IconHistory,
  IconLayoutDashboard,
  IconMenu2,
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
import { focusRingClass } from "@/components/ui/button-styles";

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
  { href: "/admin/akun", label: "Akun admin", icon: IconShieldCheck, superAdminOnly: true },
];

function isActive(pathname: string, item: AdminNavItem) {
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminNav({ roleLevel }: { roleLevel?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const items = ITEMS.filter(
    (item) => !item.superAdminOnly || roleLevel === "SUPER_ADMIN",
  );
  const activeItem = items.find((item) => isActive(pathname, item));

  function closeDrawer() {
    setOpen(false);
  }

  const navigationList = (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const active = isActive(pathname, item);
        const IconComponent = item.icon;

        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={closeDrawer}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors",
                focusRingClass,
                active
                  ? "bg-blue-50 text-content-guide ring-1 ring-inset ring-blue-200"
                  : "text-content-secondary hover:bg-background-secondary hover:text-content-primary",
              )}
            >
              <IconComponent
                size={16}
                stroke={1.25}
                aria-hidden="true"
                className={cn(
                  "shrink-0",
                  active ? "text-blue-600" : "text-content-tertiary",
                )}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      {/* Sidebar desktop */}
      <nav
        aria-label="Navigasi admin"
        className="hidden rounded-xl border border-stroke-primary bg-surface p-2 lg:flex lg:flex-col"
      >
        <p className="px-2.5 pb-2 pt-1.5 text-xs font-semibold text-content-secondary">
          Menu admin
        </p>
        {navigationList}
        <div className="mt-3 border-t border-stroke-primary pt-3">
          <AdminLogoutButton className="w-full justify-start" />
        </div>
      </nav>

      {/* Pemicu drawer di layar kecil */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={cn(
            "flex w-full items-center justify-between gap-3 rounded-xl border border-stroke-primary bg-surface px-3.5 py-2.5 text-left transition-colors hover:border-stroke-secondary",
            focusRingClass,
          )}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
              <IconMenu2 size={20} stroke={1.5} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-content-secondary">
                Menu admin
              </span>
              <span className="block truncate text-sm font-semibold text-content-primary">
                {activeItem?.label ?? "Navigasi admin"}
              </span>
            </span>
          </span>
          <IconChevronDown
            size={20}
            stroke={1.5}
            aria-hidden="true"
            className="shrink-0 text-content-tertiary"
          />
        </button>

        <Drawer
          isOpen={open}
          onClose={closeDrawer}
          position="left"
          width="sm"
          title="Menu admin"
          closeLabel="Tutup menu admin"
          panelClassName="flex flex-col gap-3 p-3"
        >
          {navigationList}
          <div className="mt-auto border-t border-stroke-primary pt-3">
            <AdminLogoutButton className="w-full justify-start" />
          </div>
        </Drawer>
      </div>
    </>
  );
}
