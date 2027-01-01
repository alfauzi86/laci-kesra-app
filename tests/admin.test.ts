import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildReportExportHref,
  buildReportHref,
  parseReportQuery,
} from "@/lib/admin/report-params";
import {
  firstDayOfMonthIso,
  formatIsoDateId,
  formatNumber,
  isReportType,
  slugify,
} from "@/lib/admin/shared";

describe("admin/report-params", () => {
  it("memakai bawaan stok dan bulan berjalan untuk parameter tidak valid", () => {
    const query = parseReportQuery(new URLSearchParams("jenis=lain&dari=x&sampai=y"));
    assert.equal(query.type, "stok");
    assert.equal(query.dari, firstDayOfMonthIso(query.sampai));
    assert.equal(query.category, null);
  });

  it("menukar rentang tanggal bila terbalik", () => {
    const query = parseReportQuery({
      jenis: "permintaan",
      dari: "2027-01-20",
      sampai: "2027-01-05",
      kategori: ["atk", "abaikan"],
    });
    assert.equal(query.type, "permintaan");
    assert.equal(query.dari, "2027-01-05");
    assert.equal(query.sampai, "2027-01-20");
    assert.equal(query.category, "atk");
  });

  it("membangun tautan laporan dan ekspor Excel", () => {
    const query = parseReportQuery({
      jenis: "masuk",
      dari: "2027-01-01",
      sampai: "2027-01-31",
      kategori: "atk",
    });
    assert.equal(
      buildReportHref(query),
      "/admin/laporan?jenis=masuk&dari=2027-01-01&sampai=2027-01-31&kategori=atk",
    );
    assert.equal(
      buildReportExportHref(query),
      "/api/admin/laporan/excel?jenis=masuk&dari=2027-01-01&sampai=2027-01-31&kategori=atk",
    );
    assert.equal(
      buildReportHref(query, { category: null }),
      "/admin/laporan?jenis=masuk&dari=2027-01-01&sampai=2027-01-31",
    );
  });
});

describe("admin/shared", () => {
  it("memvalidasi jenis laporan", () => {
    assert.equal(isReportType("stok"), true);
    assert.equal(isReportType("permintaan"), true);
    assert.equal(isReportType("lain"), false);
    assert.equal(isReportType(undefined), false);
  });

  it("membuat slug yang aman dari teks", () => {
    assert.equal(slugify("  Alat Tulis Kantor  "), "alat-tulis-kantor");
    assert.equal(slugify("Konsumsi -- Rapat!!"), "konsumsi-rapat");
    assert.equal(slugify("Café & Snack"), "cafe-snack");
  });

  it("memformat tanggal dan angka untuk tampilan", () => {
    assert.equal(formatIsoDateId("2027-01-05"), "05/01/2027");
    assert.equal(formatIsoDateId("tidak-valid"), "tidak-valid");
    assert.equal(formatNumber(1500), "1.500");
    assert.equal(firstDayOfMonthIso("2027-02-17"), "2027-02-01");
  });
});
