"use client";

import { Button } from "@idds/react";
import { IconMoon, IconSun } from "@tabler/icons-react";
import { useTheme } from "@/components/providers/theme-provider";

export function ThemeToggle() {
  const { toggleTheme } = useTheme();

  return (
    <Button
      type="button"
      hierarchy="secondary"
      size="lg"
      onClick={toggleTheme}
      title="Ganti mode terang atau gelap"
      aria-label="Ganti mode terang atau gelap"
      className="size-11 rounded-full px-0"
    >
      <IconSun
        size={20}
        stroke={1.5}
        aria-hidden="true"
        className="hidden dark:block"
      />
      <IconMoon
        size={20}
        stroke={1.5}
        aria-hidden="true"
        className="block dark:hidden"
      />
    </Button>
  );
}
