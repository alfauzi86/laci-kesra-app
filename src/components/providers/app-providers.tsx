"use client";

import type { ReactNode } from "react";
import { ToastProvider } from "@idds/react";
import { AdminAuthProvider } from "../auth/admin-auth-provider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AdminAuthProvider>{children}</AdminAuthProvider>
    </ToastProvider>
  );
}
