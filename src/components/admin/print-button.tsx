"use client";

import { IconPrinter } from "@tabler/icons-react";
import { adminBtnSecondary } from "./styles";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={adminBtnSecondary}
    >
      <IconPrinter size={16} stroke={1.25} aria-hidden="true" />
      Cetak / Simpan PDF
    </button>
  );
}
