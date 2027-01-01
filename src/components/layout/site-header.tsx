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
    <header className="no-print sticky top-0 z-40 border-b border-stroke-primary bg-background-primary/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="LACI KESRA, kembali ke Dashboard"
          className="group flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
        >
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-blue-500 text-white transition-colors group-hover:bg-blue-600 dark:group-hover:bg-blue-400"
          >
            <IconArchive size={20} stroke={1.5} />
          </span>
          <span className="min-w-0">
            <span className="block whitespace-nowrap text-lg font-bold leading-none text-content-primary">
              LACI KESRA
            </span>
            <span className="mt-1 hidden whitespace-nowrap text-xs leading-none text-content-secondary lg:block">
              Layanan Administrasi dan Catatan Inventaris Kesra
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <nav aria-label="Navigasi utama" className="hidden h-16 md:block">
            <ul className="flex h-full items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const active = isNavActive(pathname, item.href);
                const itemClassName = cn(
                  "relative flex h-full items-center px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
                  active
                    ? "text-content-guide after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-blue-500"
                    : "text-content-secondary hover:text-content-primary",
                );

                return (
                  <li key={item.href} className="h-full">
                    {item.href === "/admin" ? (
                      <button
                        type="button"
                        onClick={requestAdminAccess}
                        aria-current={active ? "page" : undefined}
                        className={itemClassName}
                      >
                        {item.label}
                      </button>
                    ) : (
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={itemClassName}
                      >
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
