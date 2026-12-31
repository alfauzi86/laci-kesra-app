"use client";

import type { ReactNode } from "react";
import { ToastProvider } from "@idds/react";
import { AdminAuthProvider } from "../auth/admin-auth-provider";
import { ThemeProvider } from "./theme-provider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AdminAuthProvider>{children}</AdminAuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
