"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { FormEvent } from "react";
import { Modal, PasswordInput, TextField } from "@idds/react";
import { IconAlertCircle, IconLogin, IconUser } from "@tabler/icons-react";
import { loginAdmin } from "@/lib/auth/actions";
import { useActionToast } from "@/components/providers/use-action-toast";

type AdminLoginDialogProps = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

export function AdminLoginDialog({
  open,
  onClose,
  onSuccess,
}: AdminLoginDialogProps) {
  const notify = useActionToast();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const usernameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const timer = window.setTimeout(() => {
      usernameRef.current?.focus();
    }, 80);

    return () => window.clearTimeout(timer);
  }, [open]);

  function resetForm() {
    setUsername("");
    setPassword("");
    setErrorMessage(null);
  }

  function handleClose() {
    if (isPending) {
      return;
    }

    resetForm();
    onClose();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const trimmedUsername = username.trim();

    if (!trimmedUsername || !password) {
      setErrorMessage("Username dan password wajib diisi.");
      return;
    }

    setErrorMessage(null);

    const formData = new FormData();
    formData.set("username", trimmedUsername);
    formData.set("password", password);

    startTransition(async () => {
      try {
        const result = await loginAdmin(formData);

        if (result.success) {
          notify.success(
            "Selamat datang di panel admin.",
            "Berhasil masuk",
          );
          resetForm();
          onSuccess();
          return;
        }

        notify.error(result.message ?? "Login gagal. Silakan coba lagi.");
      } catch {
        notify.error("Terjadi kesalahan. Silakan coba lagi.");
      }
    });
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Masuk Admin"
      size="sm"
      paddingBody="20px 24px"
      closeLabel="Tutup dialog login admin"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <p className="text-sm leading-relaxed text-neutral-600">
          Khusus administrator LACI KESRA. Masukkan kredensial Anda untuk
          membuka halaman admin.
        </p>

        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
          >
            <IconAlertCircle
              size={18}
              stroke={2}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-red-500"
            />
            <p className="leading-relaxed">{errorMessage}</p>
          </div>
        ) : null}

        <TextField
          ref={usernameRef}
          id="admin-username"
          name="username"
          label="Username"
          value={username}
          onChange={setUsername}
          placeholder="Masukkan username"
          autoComplete="username"
          showClearButton={false}
          prefixIcon={
            <IconUser
              size={18}
              stroke={1.9}
              aria-hidden="true"
              className="text-neutral-500"
            />
          }
          maxLength={120}
          disabled={isPending}
          spellCheck={false}
          required
        />

        <PasswordInput
          id="admin-password"
          name="password"
          label="Password"
          value={password}
          onChange={setPassword}
          placeholder="Masukkan password"
          autoComplete="current-password"
          maxLength={120}
          disabled={isPending}
          required
        />

        <div className="mt-1 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="inline-flex h-11 items-center justify-center rounded-[10px] border border-neutral-200 bg-surface px-5 text-sm font-semibold text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-blue-500 px-5 text-sm font-semibold text-white shadow-[0_2px_8px_rgba(9,104,246,0.28)] transition-colors hover:bg-blue-600 dark:hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? (
              <span
                aria-hidden="true"
                className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
            ) : (
              <IconLogin size={18} stroke={2} aria-hidden="true" />
            )}
            {isPending ? "Memeriksa..." : "Login"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
