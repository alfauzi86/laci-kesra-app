import { cookies } from "next/headers";
import { sealData, unsealData } from "iron-session";
import type { AdminRoleValue } from "./roles";
import { isAdminRole } from "./roles";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_TTL_SECONDS } from "./constants";

export type AdminSessionData = {
  role: "admin";
  userId: string | null;
  username: string;
  name: string;
  roleLevel: AdminRoleValue;
};

export type AdminSessionActor = {
  userId: string | null;
  username: string;
  name: string;
  roleLevel: AdminRoleValue;
};

const MIN_SESSION_SECRET_LENGTH = 32;

let warnedInvalidSecret = false;

function getSessionPassword(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();

  if (!secret || secret.length < MIN_SESSION_SECRET_LENGTH) {
    if (!warnedInvalidSecret && process.env.NODE_ENV !== "test") {
      warnedInvalidSecret = true;
      console.error(
        `ADMIN_SESSION_SECRET wajib diisi minimal ${MIN_SESSION_SECRET_LENGTH} karakter.`,
      );
    }
    return null;
  }

  return secret;
}

export async function createAdminSessionToken(
  actor: AdminSessionActor,
): Promise<string | null> {
  const password = getSessionPassword();
  if (!password) {
    return null;
  }

  return sealData(
    {
      role: "admin",
      userId: actor.userId,
      username: actor.username,
      name: actor.name,
      roleLevel: actor.roleLevel,
    } satisfies AdminSessionData,
    { password, ttl: ADMIN_SESSION_TTL_SECONDS },
  );
}

export async function unsealAdminSession(
  token: string | undefined,
): Promise<AdminSessionData | null> {
  if (!token) {
    return null;
  }

  const password = getSessionPassword();
  if (!password) {
    return null;
  }

  try {
    const data = await unsealData<Partial<AdminSessionData>>(token, {
      password,
      ttl: ADMIN_SESSION_TTL_SECONDS,
    });

    if (data.role !== "admin") {
      return null;
    }

    if (isAdminRole(data.roleLevel) && typeof data.username === "string") {
      return {
        role: "admin",
        userId: typeof data.userId === "string" ? data.userId : null,
        username: data.username,
        name:
          typeof data.name === "string" && data.name.trim()
            ? data.name
            : data.username,
        roleLevel: data.roleLevel,
      };
    }

    // Kompatibilitas sesi lama yang hanya menyimpan { role: "admin" }.
    const fallbackUsername = process.env.ADMIN_USERNAME?.trim() || "admin";
    return {
      role: "admin",
      userId: null,
      username: fallbackUsername,
      name: "Administrator",
      roleLevel: "SUPER_ADMIN",
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionData | null> {
  // Dibaca saat request dan tidak ikut prerender static shell, karena
  // verifikasi segel iron-session bergantung pada waktu saat ini.
  "use cache: private";

  const cookieStore = await cookies();
  return unsealAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminSession()) !== null;
}
