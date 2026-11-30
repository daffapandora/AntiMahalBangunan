import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateBaseQuantity,
  evaluateMinStockAlert,
  formatDocumentNumber,
  validateCashPayment,
  validateCheckoutTotals,
  validateStoreStockAvailability,
  type StockSnapshot,
} from "../../lib/domain-controllers";

test("UC-02 & UC-03 / BR-02: Konversi multi-satuan menghasilkan kuantitas satuan dasar tepat (sunny-day)", () => {
  assert.equal(calculateBaseQuantity(2, 100), 200); // 2 Dus paku * 100 Ons/Dus = 200 Ons
  assert.equal(calculateBaseQuantity(1, 50), 50); // 1 Sak semen * 50 Kg/Sak = 50 Kg
  assert.equal(calculateBaseQuantity(2.5, 4), 10); // 2.5 Batang pipa * 4 m/Batang = 10 m
});

test("UC-02 & UC-03 / BR-02 (BVA): Konversi menolak kuantitas <= 0 atau faktor konversi <= 0", () => {
  assert.throws(() => calculateBaseQuantity(0, 100), /Kuantitas harus lebih besar dari 0/);
  assert.throws(() => calculateBaseQuantity(-2, 50), /Kuantitas harus lebih besar dari 0/);
  assert.throws(() => calculateBaseQuantity(3, 0), /Faktor konversi satuan harus lebih besar dari 0/);
  assert.throws(() => calculateBaseQuantity(3, -1), /Faktor konversi satuan harus lebih besar dari 0/);
});

test("UC-03 / BR-04: Validasi keranjang menolak keranjang kosong, diskon negatif, dan manipulasi subtotal/total", () => {
  assert.throws(
    () => validateCheckoutTotals([], 0, 0, 0),
    /Keranjang belanja tidak boleh kosong/
  );
  assert.throws(
    () =>
      validateCheckoutTotals(
        [{ productId: 1, quantity: 2, conversionFactor: 1, priceAtTime: 70000 }],
        -5000,
        140000,
        140000
      ),
    /Nilai diskon tidak valid/
  );
  assert.throws(
    () =>
      validateCheckoutTotals(
        [{ productId: 1, quantity: 2, conversionFactor: 1, priceAtTime: 70000 }],
        0,
        100000,
        100000
      ),
    /Subtotal transaksi tidak valid/
  );
  const valid = validateCheckoutTotals(
    [{ productId: 1, quantity: 2, conversionFactor: 1, priceAtTime: 70000 }],
    10000,
    140000,
    130000
  );
  assert.equal(valid.calculatedSubtotal, 140000);
  assert.equal(valid.finalTotal, 130000);
});

test("UC-03 / BR-03 & BR-04: Validasi stok Toko meloloskan transaksi cukup dan menolak tegas jika stok Toko kurang walau Gudang penuh", () => {
  const stockMap = new Map<number, StockSnapshot>([
    [1, { barangId: 1, nama: "Semen Gresik 50 Kg", tokoStock: 50, gudangStock: 200, minStok: 20 }],
    [2, { barangId: 2, nama: "Cat Tembok 5 Kg", tokoStock: 4, gudangStock: 100, minStok: 10 }],
  ]);

  const ok = validateStoreStockAvailability(
    [{ productId: 1, quantity: 2, conversionFactor: 1, priceAtTime: 70000 }],
    stockMap
  );
  assert.equal(ok[0].requiredBaseQty, 2);
  assert.equal(ok[0].remainingTokoStock, 48);

  // BVA: minta 5 saat Toko hanya punya 4 (meski Gudang punya 100) -> harus DITOLAK + saran mutasi
  assert.throws(
    () =>
      validateStoreStockAvailability(
        [{ productId: 2, quantity: 5, conversionFactor: 1, priceAtTime: 85000 }],
        stockMap
      ),
    /Stok etalase Toko tidak cukup.*Mutasi Stok/
  );
});

test("UC-03 / BR-04: Validasi pembayaran tunai menghitung kembalian dan menolak nominal kurang", () => {
  assert.deepEqual(validateCashPayment("Tunai", 150000, 140000), { change: 10000 });
  assert.throws(() => validateCashPayment("Tunai", 100000, 140000), /Uang tunai tidak cukup/);
  assert.deepEqual(validateCashPayment("Debit", 0, 140000), { change: 0 });
});

test("UC-03: Evaluasi batas stok minimum memicu peringatan saat sisa stok Toko <= minStok", () => {
  const alert = evaluateMinStockAlert(1, "Semen Gresik 50 Kg", 18, 20);
  assert.ok(alert !== null);
  assert.equal(alert.stokToko, 18);

  const safe = evaluateMinStockAlert(1, "Semen Gresik 50 Kg", 25, 20);
  assert.equal(safe, null);
});

test("UC-03..UC-07 / BR-07: Format penomoran dokumen bulanan mengikuti pola KODE/MMYY/XXXXX", () => {
  const oct2026 = new Date(2026, 9, 15); // bulan index 9 = Oktober
  assert.equal(formatDocumentNumber("FJ", oct2026, 1), "FJ/1026/00001");
  assert.equal(formatDocumentNumber("FJ", oct2026, 2), "FJ/1026/00002");
  assert.equal(formatDocumentNumber("PO", oct2026, 14), "PO/1026/00014");
  assert.equal(formatDocumentNumber("GRN", oct2026, 7), "GRN/1026/00007");
  assert.equal(formatDocumentNumber("FB", oct2026, 7), "FB/1026/00007");
  assert.equal(formatDocumentNumber("MAB", oct2026, 3), "MAB/1026/00003");
  assert.throws(() => formatDocumentNumber("FJ", oct2026, 0), /bilangan bulat positif/);
});
