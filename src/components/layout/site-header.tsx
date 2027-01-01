"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconArchive } from "@tabler/icons-react";
import { cn } from "@/lib/cn";
import { useAdminAuth } from "@/components/auth/admin-auth-provider";
import { NAV_ITEMS, isNavActive } from "./nav-items";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  const pathname = usePathname();
  const { requestAdminAccess } = useAdminAuth();

  return (
    <header className="no-print sticky top-0 z-40 border-b border-neutral-200/80 bg-surface/90 backdrop-blur-md supports-[backdrop-filter]:bg-surface/80">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-[72px] lg:px-8">
        <Link
          href="/"
          aria-label="LACI KESRA, kembali ke Dashboard"
          className="group flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
        >
          <span
            aria-hidden="true"
            className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[10px] bg-blue-500 text-white shadow-[0_2px_8px_rgba(9,104,246,0.28)] transition-colors group-hover:bg-blue-600 dark:group-hover:bg-blue-400"
          >
            <span className="absolute inset-x-0 top-0 h-1/2 bg-white/10" />
            <IconArchive size={19} stroke={2} className="relative" />
          </span>
          <span className="min-w-0">
            <span className="block whitespace-nowrap text-[17px] font-bold leading-none tracking-[-0.02em] text-neutral-900">
              LACI KESRA
            </span>
            <span className="mt-1 hidden whitespace-nowrap text-[11px] font-medium leading-none text-neutral-500 lg:block">
              Layanan Administrasi dan Catatan Inventaris Kesra
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <nav aria-label="Navigasi utama" className="hidden md:block">
            <ul className="flex items-center gap-0.5 rounded-full border border-neutral-200/80 bg-neutral-100/80 p-1">
              {NAV_ITEMS.map((item) => {
                const active = isNavActive(pathname, item.href);
                const Icon = item.icon;
                const itemClassName = cn(
                  "flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 lg:px-4",
                  active
                    ? "bg-surface text-blue-700 shadow-[0_1px_3px_rgba(16,24,40,0.10),0_0_0_1px_rgba(16,24,40,0.04)]"
                    : "text-neutral-600 hover:bg-surface/70 hover:text-neutral-900",
                );
                const iconClassName = active
                  ? "text-blue-600"
                  : "text-neutral-500";

                return (
                  <li key={item.href}>
                    {item.href === "/admin" ? (
                      <button
                        type="button"
                        onClick={requestAdminAccess}
                        aria-current={active ? "page" : undefined}
                        className={itemClassName}
                      >
                        <Icon
                          size={16}
                          stroke={2}
                          aria-hidden="true"
                          className={iconClassName}
                        />
                        {item.label}
                      </button>
                    ) : (
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={itemClassName}
                      >
                        <Icon
                          size={16}
                          stroke={2}
                          aria-hidden="true"
                          className={iconClassName}
                        />
                        {item.label}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
