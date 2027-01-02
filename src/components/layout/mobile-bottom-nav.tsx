"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { useAdminAuth } from "@/components/auth/admin-auth-provider";
import { NAV_ITEMS, isNavActive } from "./nav-items";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { requestAdminAccess } = useAdminAuth();

  return (
    <nav
      aria-label="Navigasi utama"
      className="no-print fixed inset-x-0 bottom-0 z-50 border-t border-stroke-primary bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-md backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-3">
        {NAV_ITEMS.map((item) => {
          const active = isNavActive(pathname, item.href);
          const Icon = item.icon;
          const itemClassName = cn(
            "relative flex min-h-[58px] flex-col items-center justify-center gap-1 px-3 py-2 text-xs font-medium leading-none transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
            active
              ? "text-content-guide"
              : "text-content-secondary active:bg-background-tertiary",
          );
          const content = (
            <>
              {active ? (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[3px] w-9 rounded-b-full bg-action"
                />
              ) : null}
              <span
                className={cn(
                  "grid h-7 w-12 place-items-center rounded-full transition-colors",
                  active && "bg-blue-100",
                )}
              >
                <Icon size={24} stroke={2} aria-hidden="true" />
              </span>
              <span>{item.label}</span>
            </>
          );

          return (
            <li key={item.href}>
              {item.href === "/admin" ? (
                <button
                  type="button"
                  onClick={requestAdminAccess}
                  aria-current={active ? "page" : undefined}
                  className={cn(itemClassName, "w-full")}
                >
                  {content}
                </button>
              ) : (
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={itemClassName}
                >
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
