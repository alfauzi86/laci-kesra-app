import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getStockStatus, summarizeStock } from "@/lib/inventory/status";

describe("inventory/status", () => {
  it("menurunkan status stok dari jumlah dan batas minimum", () => {
    assert.equal(getStockStatus(0, 5), "habis");
    assert.equal(getStockStatus(-1, 5), "habis");
    assert.equal(getStockStatus(5, 5), "menipis");
    assert.equal(getStockStatus(1, 0), "tersedia");
    assert.equal(getStockStatus(6, 5), "tersedia");
    assert.equal(getStockStatus(2, -5), "tersedia");
  });

  it("merangkum jumlah barang per status", () => {
    const summary = summarizeStock([
      { stock: 10, minimumStock: 5 },
      { stock: 4, minimumStock: 5 },
      { stock: 0, minimumStock: 1 },
      { stock: 5, minimumStock: 5 },
    ]);

    assert.deepEqual(summary, {
      total: 4,
      available: 1,
      low: 2,
      out: 1,
    });
  });
});
