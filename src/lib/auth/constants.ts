export const ADMIN_SESSION_COOKIE = "laci_kesra_admin_session";
export const ADMIN_HINT_COOKIE = "laci_kesra_admin_logged_in";

// Sesi admin berlaku 8 jam. Cookie browser kedaluwarsa 60 detik lebih awal
// agar tidak ada cookie yang masih terkirim setelah segelnya kedaluwarsa.
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60;
export const ADMIN_COOKIE_MAX_AGE = ADMIN_SESSION_TTL_SECONDS - 60;
