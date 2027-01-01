"use client";

import { Pagination as IddsPagination } from "@idds/react";
import { PAGE_SIZE_OPTIONS, type PageSize } from "@/lib/inventory/types";

type PaginationProps = {
  page: number;
  totalPages: number;
  perPage: PageSize;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (perPage: PageSize) => void;
  disabled?: boolean;
};

export function Pagination({
  page,
  totalPages,
  perPage,
  total,
  onPageChange,
  onPageSizeChange,
  disabled = false,
}: PaginationProps) {
  if (total <= 0) {
    return null;
  }

  return (
    <div className="border-t border-stroke-primary px-4 py-4 sm:px-5 lg:px-6">
      <IddsPagination
        currentPage={page}
        totalPages={totalPages}
        pageSize={perPage}
        pageSizeOptions={[...PAGE_SIZE_OPTIONS]}
        onPageChange={onPageChange}
        onPageSizeChange={(next) => onPageSizeChange(next as PageSize)}
        disabled={disabled}
        fullWidth
      />
    </div>
  );
}
