import "server-only";

import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth/session";

export async function requireAdminSession() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/?login=admin");
  }

  return session;
}
