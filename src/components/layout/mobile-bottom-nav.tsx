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
      className="no-print fixed inset-x-0 bottom-0 z-50 border-t border-neutral-200 bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(15,23,42,0.08)] backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-3">
        {NAV_ITEMS.map((item) => {
          const active = isNavActive(pathname, item.href);
          const Icon = item.icon;
          const itemClassName = cn(
            "relative flex min-h-[58px] flex-col items-center justify-center gap-1 px-3 py-2 text-[11px] font-medium leading-none transition-colors focus-visible:bg-blue-50 focus-visible:outline-none",
            active
              ? "text-blue-700"
              : "text-neutral-500 active:bg-neutral-100",
          );
          const content = (
            <>
              {active ? (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[3px] w-9 rounded-b-full bg-blue-500"
                />
              ) : null}
              <span
                className={cn(
                  "grid h-7 w-12 place-items-center rounded-full transition-colors",
                  active && "bg-blue-100",
                )}
              >
                <Icon size={21} stroke={2} aria-hidden="true" />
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
