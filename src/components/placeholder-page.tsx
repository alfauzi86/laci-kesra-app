import type { ReactNode } from "react";
import Link from "next/link";
import {
  IconArrowLeft,
  IconClockHour4,
  IconFilePlus,
  IconSettings,
} from "@tabler/icons-react";

type PlaceholderPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  featureName: string;
  featureDescription: string;
  points: string[];
  icon: "permintaan" | "admin";
  headerAction?: ReactNode;
};

const ICONS = {
  permintaan: IconFilePlus,
  admin: IconSettings,
};

export function PlaceholderPage({
  eyebrow,
  title,
  description,
  featureName,
  featureDescription,
  points,
  icon,
  headerAction,
}: PlaceholderPageProps) {
  const Icon = ICONS[icon];

  return (
    <div className="page-backdrop">
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-16 pt-6 sm:px-6 sm:pb-20 sm:pt-8 lg:px-8 lg:pb-24 lg:pt-10">
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full border border-blue-200/70 bg-surface/80 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-blue-700 shadow-[0_1px_2px_rgba(16,24,40,0.04)] backdrop-blur sm:text-[11px]">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-blue-500"
              />
              {eyebrow}
            </p>
            <h1 className="mt-3.5 text-[26px] font-bold leading-tight tracking-[-0.03em] text-neutral-900 sm:text-[32px] lg:text-[34px]">
              {title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600 sm:text-[15px]">
              {description}
            </p>
          </div>
          {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
        </div>

        <section className="relative overflow-hidden rounded-2xl border border-neutral-200/80 bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-blue-100/50 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-16 size-64 rounded-full bg-blue-50 blur-3xl"
          />

          <div className="relative mx-auto flex max-w-2xl flex-col items-center px-5 py-12 text-center sm:px-8 sm:py-16 lg:py-20">
            <span className="relative grid size-16 place-items-center rounded-2xl bg-blue-500 text-white shadow-[0_10px_24px_-8px_rgba(9,104,246,0.5)]">
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/20 to-transparent"
              />
              <Icon
                size={30}
                stroke={1.9}
                aria-hidden="true"
                className="relative"
              />
            </span>

            <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-blue-700">
              <IconClockHour4 size={13} stroke={2} aria-hidden="true" />
              Segera Hadir
            </span>

            <h2 className="mt-4 text-xl font-bold tracking-[-0.02em] text-neutral-900 sm:text-2xl">
              {featureName}
            </h2>
            <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-neutral-600 sm:text-[15px]">
              {featureDescription}
            </p>

            <ul className="mt-6 grid w-full gap-2.5 text-left sm:grid-cols-2">
              {points.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 rounded-xl border border-neutral-200/80 bg-neutral-50/80 px-3.5 py-3 text-xs leading-relaxed text-neutral-600 sm:text-[13px]"
                >
                  <span
                    aria-hidden="true"
                    className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500"
                  />
                  {point}
                </li>
              ))}
            </ul>

            <Link
              href="/"
              className="mt-7 inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-blue-500 px-5 text-sm font-semibold text-white shadow-[0_2px_8px_rgba(9,104,246,0.28)] transition-colors hover:bg-blue-600 dark:hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20"
            >
              <IconArrowLeft size={17} stroke={2} aria-hidden="true" />
              Kembali ke Dashboard
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
