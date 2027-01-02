import Link from "next/link";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { focusRingClass } from "@/components/ui/button-styles";

type AdminPaginationProps = {
  basePath: string;
  params?: Record<string, string | undefined>;
  page: number;
  totalPages: number;
  total: number;
  label?: string;
};

function buildHref(
  basePath: string,
  params: Record<string, string | undefined>,
  page: number,
) {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value) {
      search.set(key, value);
    }
  }

  if (page > 1) {
    search.set("page", String(page));
  }

  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function AdminPagination({
  basePath,
  params = {},
  page,
  totalPages,
  total,
  label = "data",
}: AdminPaginationProps) {
  if (total === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3 border-t border-stroke-primary px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-content-secondary">
        Halaman <span className="font-semibold text-content-secondary">{page}</span>{" "}
        dari{" "}
        <span className="font-semibold text-content-secondary">{totalPages}</span>{" "}
        &middot; {total} {label}
      </p>

      {totalPages > 1 ? (
        <div className="flex items-center gap-2">
          <PageLink
            href={buildHref(basePath, params, Math.max(1, page - 1))}
            disabled={page <= 1}
            label="Sebelumnya"
            icon={<IconChevronLeft size={16} stroke={1.25} aria-hidden="true" />}
          />
          <PageLink
            href={buildHref(basePath, params, Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            label="Berikutnya"
            icon={<IconChevronRight size={16} stroke={1.25} aria-hidden="true" />}
            iconAfter
          />
        </div>
      ) : null}
    </div>
  );
}

function PageLink({
  href,
  disabled,
  label,
  icon,
  iconAfter = false,
}: {
  href: string;
  disabled: boolean;
  label: string;
  icon: React.ReactNode;
  iconAfter?: boolean;
}) {
  const className = `inline-flex h-9 items-center gap-1.5 rounded-lg border border-stroke-primary bg-surface px-3 text-caption font-medium text-content-secondary transition-colors hover:border-stroke-secondary hover:bg-background-secondary ${focusRingClass}`;

  if (disabled) {
    return (
      <span
        aria-disabled="true"
        className={`${className} cursor-not-allowed opacity-45`}
      >
        {!iconAfter ? icon : null}
        {label}
        {iconAfter ? icon : null}
      </span>
    );
  }

  return (
    <Link href={href} className={className}>
      {!iconAfter ? icon : null}
      {label}
      {iconAfter ? icon : null}
    </Link>
  );
}
