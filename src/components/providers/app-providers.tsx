"use client";

import type { ReactNode } from "react";
import { ConfirmationProvider, ToastProvider } from "@idds/react";
import { AdminAuthProvider } from "../auth/admin-auth-provider";
import { ThemeProvider } from "./theme-provider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ConfirmationProvider>
          <AdminAuthProvider>{children}</AdminAuthProvider>
        </ConfirmationProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
