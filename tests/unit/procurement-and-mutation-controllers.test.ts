import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateGrnWarehouseIncrement,
  resolvePurchaseOrderStatus,
  validateFakturBeliMatch,
  validateStockTransfer,
} from "../../lib/domain-controllers";

test("UC-05 / BR-02 & BR-08: Penerimaan barang (GRN) mengonversi satuan beli ke satuan dasar Gudang", () => {
  assert.equal(calculateGrnWarehouseIncrement(100, 1), 100); // 100 Sak semen
  assert.equal(calculateGrnWarehouseIncrement(5, 100), 500); // 5 Dus paku * 100 Ons = 500 Ons
  assert.throws(() => calculateGrnWarehouseIncrement(0, 100), /Kuantitas harus lebih besar dari 0/);
});

test("UC-04 & UC-05: Resolusi status Purchase Order akurat untuk Baru, TerimaSebagian, dan TerimaSemua", () => {
  assert.equal(
    resolvePurchaseOrderStatus([{ qty: 100, qtyDiterima: 0 }]),
    "Baru"
  );
  assert.equal(
    resolvePurchaseOrderStatus([
      { qty: 100, qtyDiterima: 60 },
      { qty: 50, qtyDiterima: 50 },
    ]),
    "TerimaSebagian"
  );
  assert.equal(
    resolvePurchaseOrderStatus([
      { qty: 100, qtyDiterima: 100 },
      { qty: 50, qtyDiterima: 50 },
    ]),
    "TerimaSemua"
  );
});

test("UC-06 / BR-08: Pencocokan Faktur Beli meloloskan tagihan sesuai GRN dan menolak selisih tagihan", () => {
  const matched = validateFakturBeliMatch(6200000, 6200000);
  assert.equal(matched.matchedTotal, 6200000);
  assert.equal(matched.discrepancy, 0);

  const autoMatched = validateFakturBeliMatch(6200000, null);
  assert.equal(autoMatched.matchedTotal, 6200000);

  assert.throws(
    () => validateFakturBeliMatch(6200000, 6500000),
    /tidak cocok dengan total GRN/
  );
});

test("UC-07 / BR-03: Mutasi stok antarlokasi memvalidasi arah transfer dan kecukupan stok sumber", () => {
  const transfer = validateStockTransfer({
    lokasiAsal: "Gudang",
    lokasiTujuan: "Toko",
    qty: 15,
    availableSourceStock: 200,
    barangNama: "Semen Gresik 50 Kg",
  });
  assert.equal(transfer.qtyDasar, 15);
  assert.equal(transfer.remainingSourceStock, 185);

  assert.throws(
    () =>
      validateStockTransfer({
        lokasiAsal: "Gudang",
        lokasiTujuan: "Gudang",
        qty: 10,
        availableSourceStock: 200,
      }),
    /tidak boleh sama/
  );

  assert.throws(
    () =>
      validateStockTransfer({
        lokasiAsal: "Gudang",
        lokasiTujuan: "Toko",
        qty: 250,
        availableSourceStock: 200,
        barangNama: "Semen Gresik 50 Kg",
      }),
    /tidak mencukupi/
  );
});
