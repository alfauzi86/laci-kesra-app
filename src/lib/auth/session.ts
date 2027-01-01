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
  issuedAt: number;
  passwordFingerprint: string | null;
};

export type AdminSessionActor = {
  userId: string | null;
  username: string;
  name: string;
  roleLevel: AdminRoleValue;
  issuedAt: number;
  passwordFingerprint: string | null;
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
      issuedAt: actor.issuedAt,
      passwordFingerprint: actor.passwordFingerprint,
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

    if (
      isAdminRole(data.roleLevel) &&
      typeof data.username === "string" &&
      Number.isSafeInteger(data.issuedAt) &&
      typeof data.issuedAt === "number" &&
      data.issuedAt <= Date.now() &&
      Date.now() - data.issuedAt <= ADMIN_SESSION_TTL_SECONDS * 1000
    ) {
      return {
        role: "admin",
        userId: typeof data.userId === "string" ? data.userId : null,
        username: data.username,
        name:
          typeof data.name === "string" && data.name.trim()
            ? data.name
            : data.username,
        roleLevel: data.roleLevel,
        issuedAt: data.issuedAt,
        passwordFingerprint:
          typeof data.passwordFingerprint === "string"
            ? data.passwordFingerprint
            : null,
      };
    }

    // Sesi lama tidak memiliki userId/peran terverifikasi. Minta login ulang
    // daripada menaikkan sesi lama menjadi SUPER_ADMIN.
    return null;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionData | null> {
  // Dibaca saat request dan tidak ikut prerender static shell, karena
  // verifikasi segel iron-session bergantung pada waktu saat ini.
  "use cache: private";

  const cookieStore = await cookies();
  const session = await unsealAdminSession(
    cookieStore.get(ADMIN_SESSION_COOKIE)?.value,
  );

  if (!session) {
    return null;
  }

  // Sesi akun database divalidasi ulang ke basis data agar perubahan peran,
  // penonaktifan, penghapusan, dan reset kata sandi segera berlaku.
  if (session.userId) {
    try {
      const { getPrisma } = await import("@/lib/prisma");
      const { createPasswordFingerprint } = await import("./credentials");
      const user = await getPrisma().adminUser.findUnique({
        where: { id: session.userId },
        select: {
          username: true,
          name: true,
          role: true,
          active: true,
          passwordHash: true,
        },
      });

      if (
        !user ||
        !user.active ||
        !session.passwordFingerprint ||
        createPasswordFingerprint(user.passwordHash) !==
          session.passwordFingerprint
      ) {
        return null;
      }

      return {
        ...session,
        username: user.username,
        name: user.name,
        roleLevel: user.role,
      };
    } catch {
      return null;
    }
  }

  return session;
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminSession()) !== null;
}
