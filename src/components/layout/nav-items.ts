import type { ComponentType } from "react";
import {
  IconFilePlus,
  IconLayoutDashboard,
  IconSearch,
  IconSettings,
} from "@tabler/icons-react";

export type NavIcon = ComponentType<{
  size?: number | string;
  stroke?: number | string;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

export type NavItem = {
  href: string;
  label: string;
  icon: NavIcon;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: IconLayoutDashboard },
  { href: "/permintaan", label: "Permintaan", icon: IconFilePlus },
  { href: "/lacak", label: "Lacak", icon: IconSearch },
  { href: "/admin", label: "Admin", icon: IconSettings },
];

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
