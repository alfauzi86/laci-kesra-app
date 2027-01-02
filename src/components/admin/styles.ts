import {
  buttonBaseClass,
  buttonDangerOutlineClass,
  buttonDangerSolidClass,
  buttonPrimaryClass,
  buttonSecondaryClass,
  buttonSmallClass,
} from "@/components/ui/button-styles";

export const adminCardClass =
  "rounded-xl border border-stroke-primary bg-surface";

export const adminInputClass =
  "h-11 w-full rounded-lg border border-stroke-primary bg-surface px-3 text-sm text-content-primary transition-colors placeholder:text-content-tertiary hover:border-stroke-secondary focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/25 disabled:cursor-not-allowed disabled:bg-background-tertiary disabled:text-content-tertiary";

export const adminLabelClass =
  "mb-1.5 block text-sm font-medium text-content-primary";

export const adminBtnPrimary = `${buttonPrimaryClass} h-10 px-4`;

export const adminBtnSecondary = `${buttonSecondaryClass} h-10 px-4`;

export const adminBtnDanger = `${buttonDangerOutlineClass} h-10 px-4`;

export const adminBtnDangerSolid = `${buttonDangerSolidClass} h-10 px-4`;

export const adminBtnSmall = `${buttonSmallClass} gap-1`;
export const adminBtnSmallDanger = `${adminBtnSmall} border-red-200 bg-surface text-red-700 hover:border-red-300 hover:bg-red-50`;
export const adminBtnIcon = `${buttonBaseClass} h-8 w-8 px-0`;
export const adminBtnIconDanger = `${adminBtnIcon} border-red-200 bg-surface text-red-700 hover:border-red-300 hover:bg-red-50`;
export const adminBtnSmallSuccess = `${adminBtnSmall} bg-green-600 text-white hover:bg-green-700`;

export const adminTableClass = "w-full min-w-[720px] border-collapse text-left text-sm";

export const adminThClass =
  "whitespace-nowrap border-b border-stroke-primary bg-background-secondary px-4 py-3 text-xs font-medium text-content-secondary";

export const adminTdClass = "border-b border-stroke-primary px-4 py-3.5 align-middle last:border-b-0";
