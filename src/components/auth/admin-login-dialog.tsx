"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { FormEvent } from "react";
import { Alert, Modal, PasswordInput, TextField } from "@idds/react";
import { IconLock, IconLogin, IconUser } from "@tabler/icons-react";
import { loginAdmin } from "@/lib/auth/actions";
import { useActionToast } from "@/components/providers/use-action-toast";
import {
  buttonPrimaryClass,
  buttonSecondaryClass,
} from "@/components/ui/button-styles";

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
      setErrorMessage("Nama pengguna dan kata sandi wajib diisi.");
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

        notify.error(
          result.message ?? "Nama pengguna atau kata sandi tidak sesuai.",
        );
      } catch {
        notify.error(
          "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.",
        );
      }
    });
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Masuk admin"
      size="sm"
      paddingBody="24px"
      closeLabel="Tutup dialog masuk admin"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col items-center text-center">
          <span className="grid size-12 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-200">
            <IconLock size={24} stroke={2} aria-hidden="true" />
          </span>
          <p className="mt-3 text-caption-small font-semibold uppercase tracking-[0.12em] text-content-guide">
            LACI KESRA
          </p>
        </div>

        {errorMessage ? (
          <Alert
            variant="critical"
            title="Tidak dapat masuk"
            message={errorMessage}
          />
        ) : null}

        <div className="flex flex-col gap-3">
          <TextField
            ref={usernameRef}
            id="admin-username"
            name="username"
            label="Nama pengguna"
            value={username}
            onChange={setUsername}
            placeholder="Masukkan nama pengguna"
            autoComplete="username"
            showClearButton={false}
            prefixIcon={
              <IconUser
                size={20}
                stroke={1.5}
                aria-hidden="true"
                className="text-content-secondary"
              />
            }
            size="lg"
            maxLength={120}
            disabled={isPending}
            spellCheck={false}
            required
          />

          <PasswordInput
            id="admin-password"
            name="password"
            label="Kata sandi"
            value={password}
            onChange={setPassword}
            placeholder="Masukkan kata sandi"
            autoComplete="current-password"
            prefixIcon={
              <IconLock
                size={20}
                stroke={1.5}
                aria-hidden="true"
                className="text-content-secondary"
              />
            }
            size="lg"
            maxLength={120}
            disabled={isPending}
            required
          />
        </div>

        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className={`${buttonSecondaryClass} h-11 flex-1 px-4`}
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isPending}
            className={`${buttonPrimaryClass} h-11 flex-1 px-4`}
          >
            {isPending ? (
              <span
                aria-hidden="true"
                className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
            ) : (
              <IconLogin size={16} stroke={1.25} aria-hidden="true" />
            )}
            {isPending ? "Memeriksa..." : "Masuk"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
