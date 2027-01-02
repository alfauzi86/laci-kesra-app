/**
 * Kelas tombol bersama agar seluruh aksi di aplikasi konsisten dengan IDDS:
 * radius 8px, bobot 500, tinggi mengikuti skala tombol IDDS (32/40/44/48/56),
 * dan indikator fokus yang jelas di mode terang maupun gelap.
 */
export const focusRingClass =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export const buttonBaseClass =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 " +
  focusRingClass;

export const buttonPrimaryClass = `${buttonBaseClass} bg-action text-action-fg hover:bg-action-hover`;

export const buttonSecondaryClass = `${buttonBaseClass} border border-stroke-primary bg-surface text-content-primary hover:bg-background-tertiary`;

export const buttonDangerOutlineClass = `${buttonBaseClass} border border-red-200 bg-surface text-red-700 hover:border-red-300 hover:bg-red-50`;

export const buttonDangerSolidClass = `${buttonBaseClass} bg-red-600 text-white hover:bg-red-700`;

export const buttonSmallClass = `${buttonBaseClass} h-8 px-2.5 text-xs`;
