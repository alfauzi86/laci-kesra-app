import "server-only";

import { refresh, revalidatePath } from "next/cache";

/** Segarkan semua tampilan yang dapat terpengaruh oleh perubahan data admin. */
export function revalidateAdminViews() {
  revalidatePath("/admin", "layout");
  revalidatePath("/");
  revalidatePath("/permintaan");
  revalidatePath("/lacak");
  refresh();
}
