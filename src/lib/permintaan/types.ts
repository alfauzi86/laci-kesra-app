import type { PermintaanItemStatus } from "@/generated/prisma/enums";

export type PermintaanCategory = {
  slug: string;
  name: string;
};

export type PermintaanItemOption = {
  id: string;
  code: string;
  name: string;
  unit: string;
  stock: number;
  minimumStock: number;
  category: {
    slug: string;
    name: string;
  };
};

export type PermintaanDraftItem = {
  itemId: string;
  jumlah: number;
};

export const MAX_NAMA_PEGAWAI_LENGTH = 100;
export const MAX_ITEMS_PER_PERMINTAAN = 50;

export type CreatePermintaanInput = {
  /** Nomor dari klien diabaikan; server selalu membuat nomor sendiri. */
  nomor?: string;
  /** Format ISO tanggal lokal: YYYY-MM-DD. */
  tanggal: string;
  namaPegawai: string;
  items: PermintaanDraftItem[];
};

export type CreatePermintaanFieldErrors = {
  nomor?: string;
  tanggal?: string;
  namaPegawai?: string;
  items?: string;
};

export type CreatePermintaanResult =
  | {
      ok: true;
      savedNomor: string;
      kodeAkses: string;
      nextNomor: string;
      today: string;
    }
  | {
      ok: false;
      message: string;
      fieldErrors: CreatePermintaanFieldErrors;
    };

export type LacakPermintaanItem = {
  itemId: string;
  code: string;
  name: string;
  unit: string;
  jumlah: number;
  jumlahDisetujui: number;
  status: PermintaanItemStatus;
  catatan: string | null;
};

export type LacakPermintaanData = {
  nomor: string;
  tanggal: Date;
  namaPegawai: string;
  status: "PENDING" | "PARTIAL" | "APPROVED" | "REJECTED" | "CANCELLED";
  catatan: string | null;
  diputuskanAt: Date | null;
  items: LacakPermintaanItem[];
};

export type LacakPermintaanResult =
  | { ok: true; data: LacakPermintaanData }
  | { ok: false; message: string };

export type UpdatePermintaanByNomorInput = {
  nomor: string;
  kodeAkses: string;
  tanggal: string;
  namaPegawai: string;
  items: PermintaanDraftItem[];
};

export type UpdatePermintaanResult =
  | { ok: true; message: string }
  | {
      ok: false;
      message: string;
      fieldErrors: CreatePermintaanFieldErrors;
    };

export type CancelPermintaanInput = {
  nomor: string;
  kodeAkses: string;
};

export type CancelPermintaanResult =
  | { ok: true; message: string }
  | { ok: false; message: string };
