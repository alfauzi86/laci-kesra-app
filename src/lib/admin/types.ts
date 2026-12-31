export type AdminActionResult =
  | { ok: true; message?: string }
  | {
      ok: false;
      message: string;
      fieldErrors?: Record<string, string>;
    };

export type AdminFieldErrors = Record<string, string>;
