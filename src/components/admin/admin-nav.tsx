"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  IconX,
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

function isActive(pathname: string, item: AdminNavItem) {
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminNav({ roleLevel }: { roleLevel?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const items = ITEMS.filter(
    (item) => !item.superAdminOnly || roleLevel === "SUPER_ADMIN",
  );
  const activeItem = items.find((item) => isActive(pathname, item));

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleResize = () => {
      if (window.matchMedia("(min-width: 1024px)").matches) {
        setOpen(false);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [open]);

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
                "flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15",
                active
                  ? "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200"
                  : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900",
              )}
            >
              <IconComponent
                size={17}
                stroke={2}
                aria-hidden="true"
                className={cn(
                  "shrink-0",
                  active ? "text-blue-600" : "text-neutral-400",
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
        className="hidden rounded-2xl border border-neutral-200/80 bg-surface p-2 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:flex lg:flex-col"
      >
        <p className="px-2.5 pb-2 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
          Menu Admin
        </p>
        {navigationList}
        <div className="mt-3 border-t border-neutral-200/80 pt-3">
          <AdminLogoutButton className="w-full justify-start" />
        </div>
      </nav>

      {/* Pemicu drawer di layar kecil */}
      <div className="lg:hidden">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="admin-mobile-nav"
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-neutral-200/80 bg-surface px-3.5 py-2.5 text-left shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-colors hover:border-neutral-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
              <IconMenu2 size={19} stroke={2} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
                Menu Admin
              </span>
              <span className="block truncate text-sm font-semibold text-neutral-900">
                {activeItem?.label ?? "Navigasi admin"}
              </span>
            </span>
          </span>
          <IconChevronDown
            size={18}
            stroke={2}
            aria-hidden="true"
            className="shrink-0 text-neutral-400"
          />
        </button>

        {open ? (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <div
              aria-hidden="true"
              onClick={closeDrawer}
              className="absolute inset-0 bg-black/50"
            />
            <div
              id="admin-mobile-nav"
              role="dialog"
              aria-modal="true"
              aria-label="Navigasi admin"
              className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-neutral-200/80 bg-surface p-3 shadow-xl"
            >
              <div className="mb-2 flex items-center justify-between gap-2 px-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
                  Menu Admin
                </p>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  aria-label="Tutup menu admin"
                  className="grid size-9 place-items-center rounded-xl text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15"
                >
                  <IconX size={18} stroke={2} aria-hidden="true" />
                </button>
              </div>
              {navigationList}
              <div className="mt-auto border-t border-neutral-200/80 pt-3">
                <AdminLogoutButton className="w-full justify-start" />
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
