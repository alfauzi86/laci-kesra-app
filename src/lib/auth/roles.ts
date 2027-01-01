export type AdminRoleValue = "SUPER_ADMIN" | "ADMIN" | "VIEWER";

export const ADMIN_ROLES: AdminRoleValue[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "VIEWER",
];

export const ADMIN_ROLE_LABEL: Record<AdminRoleValue, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  VIEWER: "Pengamat",
};

export const ADMIN_ROLE_DESCRIPTION: Record<AdminRoleValue, string> = {
  SUPER_ADMIN: "Akses penuh, termasuk mengelola akun admin.",
  ADMIN: "Mengelola permintaan, barang, stok, dan pengaturan.",
  VIEWER: "Hanya dapat melihat data tanpa mengubah apa pun.",
};

export function isAdminRole(value: unknown): value is AdminRoleValue {
  return (
    value === "SUPER_ADMIN" || value === "ADMIN" || value === "VIEWER"
  );
}

export function canWrite(role: string): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

export function canManageAdmins(role: string): boolean {
  return role === "SUPER_ADMIN";
}
