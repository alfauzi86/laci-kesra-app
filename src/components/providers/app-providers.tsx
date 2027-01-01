"use client";

import type { ReactNode } from "react";
import { ConfirmationProvider, ToastProvider } from "@idds/react";
import { AdminAuthProvider } from "../auth/admin-auth-provider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmationProvider>
        <AdminAuthProvider>{children}</AdminAuthProvider>
      </ConfirmationProvider>
    </ToastProvider>
  );
}
