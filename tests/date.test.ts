import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatIsoToDisplay,
  isValidIsoDate,
  parseDisplayToIso,
  todayIso,
} from "@/lib/permintaan/date";

describe("permintaan/date", () => {
  it("todayIso mengikuti zona waktu Asia/Jakarta", () => {
    // 2026-12-31T18:30:00Z = 2027-01-01 01:30 WIB
    assert.equal(todayIso(new Date("2026-12-31T18:30:00Z")), "2027-01-01");
    // 2026-12-31T16:59:59Z = 2026-12-31 23:59:59 WIB
    assert.equal(todayIso(new Date("2026-12-31T16:59:59Z")), "2026-12-31");
  });

  it("isValidIsoDate menolak tanggal yang tidak ada", () => {
    assert.equal(isValidIsoDate("2026-02-28"), true);
    assert.equal(isValidIsoDate("2026-02-29"), false);
    assert.equal(isValidIsoDate("2028-02-29"), true);
    assert.equal(isValidIsoDate("2026-13-01"), false);
    assert.equal(isValidIsoDate("2026-1-1"), false);
    assert.equal(isValidIsoDate(""), false);
  });

  it("mengubah format ISO ke tampilan dan sebaliknya", () => {
    assert.equal(formatIsoToDisplay("2027-01-05"), "05/01/2027");
    assert.equal(formatIsoToDisplay("bukan-tanggal"), "");
    assert.equal(parseDisplayToIso("05/01/2027"), "2027-01-05");
    assert.equal(parseDisplayToIso("31/02/2027"), null);
    assert.equal(parseDisplayToIso("2027-01-05"), null);
  });
});
