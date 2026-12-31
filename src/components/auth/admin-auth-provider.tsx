"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { ADMIN_HINT_COOKIE } from "@/lib/auth/constants";
import { AdminLoginDialog } from "./admin-login-dialog";

type AdminAuthContextValue = {
  requestAdminAccess: () => void;
};

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function useAdminAuth(): AdminAuthContextValue {
  const context = use(AdminAuthContext);

  if (!context) {
    throw new Error("useAdminAuth harus dipakai di dalam AdminAuthProvider.");
  }

  return context;
}

function hasAdminHintCookie(): boolean {
  return document.cookie
    .split("; ")
    .some((cookie) => cookie.startsWith(`${ADMIN_HINT_COOKIE}=`));
}

function shouldOpenLoginFromUrl(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return new URLSearchParams(window.location.search).get("login") === "admin";
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  // Buka dialog otomatis saat pengguna dialihkan dari /admin tanpa sesi.
  // State awal dibaca dari URL di klien; Modal baru dirender setelah mount.
  const [loginOpen, setLoginOpen] = useState(shouldOpenLoginFromUrl);
  const router = useRouter();

  // Bersihkan parameter ?login=admin dari URL tanpa memicu render ulang.
  useEffect(() => {
    const url = new URL(window.location.href);

    if (url.searchParams.get("login") !== "admin") {
      return;
    }

    url.searchParams.delete("login");
    window.history.replaceState(
      null,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, []);

  const requestAdminAccess = useCallback(() => {
    if (hasAdminHintCookie()) {
      router.push("/admin");
      return;
    }

    setLoginOpen(true);
  }, [router]);

  const handleLoginSuccess = useCallback(() => {
    setLoginOpen(false);
    router.push("/admin");
    router.refresh();
  }, [router]);

  const value = useMemo(
    () => ({ requestAdminAccess }),
    [requestAdminAccess],
  );

  return (
    <AdminAuthContext value={value}>
      {children}
      {loginOpen ? (
        <AdminLoginDialog
          open
          onClose={() => setLoginOpen(false)}
          onSuccess={handleLoginSuccess}
        />
      ) : null}
    </AdminAuthContext>
  );
}
