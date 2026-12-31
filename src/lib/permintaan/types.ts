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

export type CreatePermintaanInput = {
  nomor: string;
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
      nextNomor: string;
      today: string;
    }
  | {
      ok: false;
      message: string;
      fieldErrors: CreatePermintaanFieldErrors;
    };
