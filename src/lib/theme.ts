export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "laci-theme";

export const THEME_COLORS: Record<Theme, string> = {
  light: "#0968F6",
  dark: "#141414",
};

export function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark";
}

/**
 * Dijalankan sebelum halaman dilukis agar tema tersimpan (atau preferensi
 * sistem saat pertama kali berkunjung) langsung diterapkan tanpa kedipan.
 */
export const themeInitScript = `(function(){var t="light";try{var s=window.localStorage.getItem("${THEME_STORAGE_KEY}");if(s==="dark"||s==="light"){t=s}else if(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches){t="dark"}}catch(e){try{if(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches){t="dark"}}catch(_){}}var d=document.documentElement;d.dataset.theme=t;d.style.colorScheme=t;})();`;
