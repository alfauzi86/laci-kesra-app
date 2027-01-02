"use client";

import { useEffect, useRef, useState } from "react";
import { Tooltip } from "@idds/react";
import { IconCheck, IconCopy } from "@tabler/icons-react";
import { adminBtnIcon } from "@/components/admin/styles";

type AccessCodeCopyProps = {
  kode: string;
};

export function AccessCodeCopy({ kode }: AccessCodeCopyProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(kode);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Tooltip title={copied ? "Kode disalin" : "Salin kode akses"} placement="top">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "Kode akses disalin" : "Salin kode akses"}
        className={adminBtnIcon}
      >
        {copied ? (
          <IconCheck size={14} stroke={1.25} aria-hidden="true" className="text-green-600" />
        ) : (
          <IconCopy size={14} stroke={1.25} aria-hidden="true" />
        )}
      </button>
    </Tooltip>
  );
}
