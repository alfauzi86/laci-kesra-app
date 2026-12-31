"use client";

import { IconMoon, IconSun } from "@tabler/icons-react";
import { useTheme } from "@/components/providers/theme-provider";

export function ThemeToggle() {
  const { toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title="Ganti mode terang atau gelap"
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-surface text-neutral-600 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-colors hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 active:bg-neutral-100"
    >
      <IconSun
        size={19}
        stroke={2}
        aria-hidden="true"
        className="hidden dark:block"
      />
      <IconMoon
        size={19}
        stroke={2}
        aria-hidden="true"
        className="block dark:hidden"
      />
      <span className="sr-only dark:hidden">Aktifkan mode gelap</span>
      <span className="sr-only hidden dark:inline">Aktifkan mode terang</span>
    </button>
  );
}
