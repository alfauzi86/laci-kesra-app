import type { ReactNode } from "react";
import Link from "next/link";
import { IconArrowLeft, IconClockHour4, IconFilePlus, IconSettings } from "@tabler/icons-react";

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
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-16 pt-6 sm:px-6 sm:pb-20 sm:pt-8 lg:px-8 lg:pb-24 lg:pt-10">
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-background-secondary px-3 py-1 text-xs font-medium text-blue-700">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-blue-500" />
            {eyebrow}
          </p>
          <h1 className="mt-3.5 text-2xl font-bold leading-tight text-content-primary sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-content-secondary sm:text-base">
            {description}
          </p>
        </div>
        {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
      </div>

      <section className="rounded-xl border border-stroke-primary bg-surface">
        <div className="mx-auto flex max-w-2xl flex-col items-center px-5 py-12 text-center sm:px-8 sm:py-16 lg:py-20">
          <span className="grid size-16 place-items-center rounded-xl bg-blue-500 text-white">
            <Icon size={32} stroke={2} aria-hidden="true" />
          </span>

          <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
            <IconClockHour4 size={14} stroke={1.25} aria-hidden="true" />
            Segera hadir
          </span>

          <h2 className="mt-4 text-xl font-bold text-content-primary sm:text-2xl">
            {featureName}
          </h2>
          <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-content-secondary sm:text-base">
            {featureDescription}
          </p>

          <ul className="mt-6 grid w-full gap-2.5 text-left sm:grid-cols-2">
            {points.map((point) => (
              <li
                key={point}
                className="flex items-start gap-2.5 rounded-lg border border-stroke-primary bg-background-secondary px-3.5 py-3 text-sm leading-relaxed text-content-secondary"
              >
                <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500" />
                {point}
              </li>
            ))}
          </ul>

          <Link
            href="/"
            className="mt-7 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-500 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 dark:hover:bg-blue-400"
          >
            <IconArrowLeft size={16} stroke={1.25} aria-hidden="true" />
            Kembali ke Dashboard
          </Link>
        </div>
      </section>
    </div>
  );
}
