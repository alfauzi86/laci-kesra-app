"use client";

import { useToast } from "@idds/react";

export function useActionToast() {
  const { toast } = useToast();

  function success(message: string, title = "Berhasil") {
    toast({
      state: "positive",
      title,
      description: message,
    });
  }

  function error(message: string, title = "Gagal") {
    toast({
      state: "destructive",
      title,
      description: message,
    });
  }

  return { success, error };
}
