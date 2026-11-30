import test from "node:test";
import assert from "node:assert/strict";
import {
  PERMISSIONS,
  getNavItemsForRole,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
} from "../../lib/permissions";

test("UC-01 / BR-01: Manager memiliki akses penuh seluruh modul termasuk manajemen user & tutup buku", () => {
  assert.equal(hasPermission("Manager", PERMISSIONS.MANAGE_USERS), true);
  assert.equal(hasPermission("Manager", PERMISSIONS.MANAGE_TUTUP_BUKU), true);
  assert.equal(hasPermission("Manager", PERMISSIONS.VIEW_LAPORAN_KEUANGAN), true);
  assert.equal(hasPermission("Manager", PERMISSIONS.MANAGE_FAKTUR_JUAL), true);
});

test("UC-01 / BR-01: Admin dapat mengelola master data dan pembelian, tetapi dilarang kelola user dan tutup buku", () => {
  assert.equal(
    hasAllPermissions("Admin", [
      PERMISSIONS.MANAGE_MASTER,
      PERMISSIONS.MANAGE_PO,
      PERMISSIONS.MANAGE_FAKTUR_BELI,
      PERMISSIONS.MANAGE_MUTASI,
    ]),
    true
  );
  assert.equal(hasPermission("Admin", PERMISSIONS.MANAGE_USERS), false);
  assert.equal(hasPermission("Admin", PERMISSIONS.MANAGE_TUTUP_BUKU), false);
  assert.equal(hasPermission("Admin", PERMISSIONS.VIEW_LAPORAN_KEUANGAN), false);
});

test("UC-01 / BR-01: Kasir dibatasi pada POS penjualan, pelunasan piutang, dan lihat stok", () => {
  assert.equal(hasPermission("Kasir", PERMISSIONS.MANAGE_FAKTUR_JUAL), true);
  assert.equal(hasPermission("Kasir", PERMISSIONS.VIEW_STOK), true);
  assert.equal(
    hasAnyPermission("Kasir", [
      PERMISSIONS.MANAGE_MASTER,
      PERMISSIONS.MANAGE_PO,
      PERMISSIONS.MANAGE_PENERIMAAN,
      PERMISSIONS.MANAGE_MUTASI,
      PERMISSIONS.MANAGE_USERS,
    ]),
    false
  );
});

test("UC-01 / BR-01: Gudang dapat mengelola penerimaan, mutasi, dan opname tanpa modul finansial/POS", () => {
  assert.equal(
    hasAllPermissions("Gudang", [
      PERMISSIONS.MANAGE_PENERIMAAN,
      PERMISSIONS.MANAGE_MUTASI,
      PERMISSIONS.MANAGE_STOK_OPNAME,
      PERMISSIONS.VIEW_STOK,
    ]),
    true
  );
  assert.equal(
    hasAnyPermission("Gudang", [
      PERMISSIONS.MANAGE_FAKTUR_JUAL,
      PERMISSIONS.MANAGE_FAKTUR_BELI,
      PERMISSIONS.VIEW_KEUANGAN,
      PERMISSIONS.MANAGE_USERS,
    ]),
    false
  );
});

test("UC-01 / BR-01: Filter navigasi menu menyesuaikan hak akses peran secara ketat", () => {
  const kasirNav = getNavItemsForRole("Kasir");
  const gudangNav = getNavItemsForRole("Gudang");
  const managerNav = getNavItemsForRole("Manager");

  assert.equal(kasirNav.some((item) => item.label === "User Management"), false);
  assert.equal(gudangNav.some((item) => item.label === "Keuangan"), false);
  assert.equal(gudangNav.some((item) => item.label === "Gudang"), true);
  assert.equal(managerNav.some((item) => item.label === "User Management"), true);
});
