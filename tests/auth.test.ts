import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ADMIN_ROLES,
  canManageAdmins,
  canWrite,
  isAdminRole,
} from "@/lib/auth/roles";
import {
  hashPassword,
  verifyPassword,
} from "@/lib/auth/password";

describe("auth/roles", () => {
  it("mengenali peran admin yang valid", () => {
    for (const role of ADMIN_ROLES) {
      assert.equal(isAdminRole(role), true);
    }
    assert.equal(isAdminRole("ADMIN"), true);
    assert.equal(isAdminRole("admin"), false);
    assert.equal(isAdminRole("GUEST"), false);
    assert.equal(isAdminRole(undefined), false);
  });

  it("hanya SUPER_ADMIN yang dapat mengelola akun admin", () => {
    assert.equal(canManageAdmins("SUPER_ADMIN"), true);
    assert.equal(canManageAdmins("ADMIN"), false);
    assert.equal(canManageAdmins("VIEWER"), false);
  });

  it("ADMIN dan SUPER_ADMIN dapat menulis, VIEWER tidak", () => {
    assert.equal(canWrite("SUPER_ADMIN"), true);
    assert.equal(canWrite("ADMIN"), true);
    assert.equal(canWrite("VIEWER"), false);
    assert.equal(canWrite("PUBLIK"), false);
  });
});

describe("auth/password", () => {
  it("hash dapat diverifikasi dengan kata sandi yang sama", () => {
    const hash = hashPassword("rahasia-sekali-123");
    assert.match(hash, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    assert.equal(verifyPassword("rahasia-sekali-123", hash), true);
    assert.equal(verifyPassword("salah", hash), false);
  });

  it("hash memakai salt acak", () => {
    const a = hashPassword("sama");
    const b = hashPassword("sama");
    assert.notEqual(a, b);
    assert.equal(verifyPassword("sama", a), true);
    assert.equal(verifyPassword("sama", b), true);
  });

  it("menolak format hash yang tidak valid", () => {
    assert.equal(verifyPassword("x", ""), false);
    assert.equal(verifyPassword("x", "plain-text"), false);
    assert.equal(verifyPassword("x", "scrypt$abc$def"), false);
    assert.equal(
      verifyPassword("x", `scrypt$${"00".repeat(16)}$${"00".repeat(10)}`),
      false,
    );
  });
});
