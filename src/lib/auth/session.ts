import { cookies } from "next/headers";
import { sealData, unsealData } from "iron-session";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_TTL_SECONDS } from "./constants";

export type AdminSessionData = {
  role: "admin";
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

export async function createAdminSessionToken(): Promise<string | null> {
  const password = getSessionPassword();
  if (!password) {
    return null;
  }

  return sealData(
    { role: "admin" } satisfies AdminSessionData,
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

    return data.role === "admin" ? { role: "admin" } : null;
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
