// lib/domain-controllers.ts
// Pure domain/business-rule controller logic mapped directly from ICONIX Robustness Diagrams (UC-01..UC-07)

import type { LokasiStok, StatusPO, TipeBayarFJ } from "@prisma/client";

export interface CheckoutItemInput {
  productId: number | string;
  productName?: string;
  quantity: number;
  conversionFactor: number;
  priceAtTime: number;
}

export interface StockSnapshot {
  barangId: number;
  nama: string;
  tokoStock: number;
  gudangStock: number;
  minStok: number;
}

export interface LowStockAlert {
  barangId: number;
  nama: string;
  stokToko: number;
  minStok: number;
  message: string;
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function roundQty(value: number): number {
  return Math.round(value * 10000) / 10000;
}

/**
 * BR-02: Convert transaction quantity to smallest base unit of measure (BUoM).
 * Formula: delta_stok_dasar = Q_transaksi * K
 */
export function calculateBaseQuantity(quantity: number, conversionFactor: number): number {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Kuantitas harus lebih besar dari 0");
  }
  if (!Number.isFinite(conversionFactor) || conversionFactor <= 0) {
    throw new Error("Faktor konversi satuan harus lebih besar dari 0");
  }
  return roundQty(quantity * conversionFactor);
}

/**
 * BR-04: Validate checkout line items, subtotal, discount, and total integrity.
 */
export function validateCheckoutTotals(
  items: CheckoutItemInput[],
  discount: number,
  payloadSubtotal: number,
  payloadTotal: number
): { calculatedSubtotal: number; finalTotal: number; includesTax: boolean } {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Keranjang belanja tidak boleh kosong");
  }
  if (!Number.isFinite(discount) || discount < 0) {
    throw new Error("Nilai diskon tidak valid");
  }

  for (const item of items) {
    calculateBaseQuantity(item.quantity, item.conversionFactor);
    if (!Number.isFinite(item.priceAtTime) || item.priceAtTime <= 0) {
      throw new Error("Harga jual item harus lebih besar dari 0");
    }
  }

  const calculatedSubtotal = roundMoney(
    items.reduce((sum, item) => sum + item.quantity * item.priceAtTime, 0)
  );
  const calculatedTax = roundMoney(calculatedSubtotal * 0.11);
  const totalWithTax = roundMoney(Math.max(0, calculatedSubtotal + calculatedTax - discount));
  const totalWithoutTax = roundMoney(Math.max(0, calculatedSubtotal - discount));

  if (Math.abs(calculatedSubtotal - roundMoney(payloadSubtotal)) > 0.05) {
    throw new Error("Subtotal transaksi tidak valid");
  }

  const isWithTax = Math.abs(totalWithTax - roundMoney(payloadTotal)) <= 0.05;
  const isWithoutTax = Math.abs(totalWithoutTax - roundMoney(payloadTotal)) <= 0.05;

  if (!isWithTax && !isWithoutTax) {
    throw new Error("Total transaksi tidak valid");
  }

  return {
    calculatedSubtotal,
    finalTotal: isWithTax ? totalWithTax : totalWithoutTax,
    includesTax: isWithTax,
  };
}

/**
 * BR-04: Validate cash sufficiency for Tunai checkout transactions.
 */
export function validateCashPayment(
  paymentType: TipeBayarFJ,
  cash: number,
  finalTotal: number
): { change: number } {
  if (!Number.isFinite(cash) || cash < 0) {
    throw new Error("Nominal pembayaran tidak valid");
  }
  if (paymentType === "Tunai" && cash + 0.0001 < finalTotal) {
    throw new Error("Uang tunai tidak cukup");
  }
  return {
    change: paymentType === "Tunai" ? roundMoney(cash - finalTotal) : 0,
  };
}

/**
 * BR-03 & BR-04: Strict Toko-location stock availability validation for POS checkout.
 * Never deducts silently from Gudang; instructs staff to perform Mutasi Stok (UC-07) if needed.
 */
export function validateStoreStockAvailability(
  items: CheckoutItemInput[],
  stockMap: Map<number, StockSnapshot>
): Array<{ barangId: number; nama: string; requiredBaseQty: number; remainingTokoStock: number; minStok: number }> {
  const deductions: Array<{
    barangId: number;
    nama: string;
    requiredBaseQty: number;
    remainingTokoStock: number;
    minStok: number;
  }> = [];

  for (const item of items) {
    const barangId = Number(item.productId);
    const snapshot = stockMap.get(barangId);
    if (!snapshot) {
      throw new Error(`Produk dengan ID ${item.productId} tidak ditemukan`);
    }

    const requiredBaseQty = calculateBaseQuantity(item.quantity, item.conversionFactor);
    if (snapshot.tokoStock < requiredBaseQty) {
      const transferHint =
        snapshot.gudangStock >= requiredBaseQty - snapshot.tokoStock
          ? ` Cadangan di Gudang tersedia (${snapshot.gudangStock}); lakukan Mutasi Stok ke Toko terlebih dahulu.`
          : "";
      throw new Error(
        `Stok etalase Toko tidak cukup untuk ${snapshot.nama}. Dibutuhkan ${requiredBaseQty}, tersedia ${snapshot.tokoStock} di Toko.${transferHint}`
      );
    }

    deductions.push({
      barangId,
      nama: snapshot.nama,
      requiredBaseQty,
      remainingTokoStock: roundQty(snapshot.tokoStock - requiredBaseQty),
      minStok: snapshot.minStok,
    });
  }

  return deductions;
}

/**
 * Evaluate minimum safety-stock threshold alert on Toko location.
 */
export function evaluateMinStockAlert(
  barangId: number,
  nama: string,
  stokToko: number,
  minStok: number
): LowStockAlert | null {
  if (minStok > 0 && stokToko <= minStok) {
    return {
      barangId,
      nama,
      stokToko,
      minStok,
      message: `Stok etalase ${nama} (${stokToko}) mencapai atau di bawah batas minimum (${minStok})`,
    };
  }
  return null;
}

/**
 * UC-05 & BR-08: Convert GRN received quantity into Gudang base-unit stock increment.
 */
export function calculateGrnWarehouseIncrement(qty: number, conversionFactor: number): number {
  return calculateBaseQuantity(qty, conversionFactor);
}

/**
 * UC-05: Resolve Purchase Order fulfillment status after receiving items.
 */
export function resolvePurchaseOrderStatus(
  details: Array<{ qty: number; qtyDiterima: number }>
): StatusPO {
  const allQty = details.reduce((sum, d) => sum + d.qty, 0);
  const allReceived = details.reduce((sum, d) => sum + d.qtyDiterima, 0);
  if (allReceived <= 0) return "Baru";
  if (allReceived >= allQty) return "TerimaSemua";
  return "TerimaSebagian";
}

/**
 * UC-06 & BR-08: Match supplier invoice total against verified GRN total.
 */
export function validateFakturBeliMatch(
  grnTotal: number,
  invoiceTotal?: number | null
): { matchedTotal: number; discrepancy: number } {
  if (!Number.isFinite(grnTotal) || grnTotal < 0) {
    throw new Error("Total GRN tidak valid");
  }
  if (invoiceTotal === undefined || invoiceTotal === null) {
    return { matchedTotal: roundMoney(grnTotal), discrepancy: 0 };
  }
  if (!Number.isFinite(invoiceTotal) || invoiceTotal < 0) {
    throw new Error("Nominal faktur pembelian tidak valid");
  }
  const discrepancy = roundMoney(Math.abs(grnTotal - invoiceTotal));
  if (discrepancy > 0.05) {
    throw new Error(
      `Nominal faktur (${roundMoney(invoiceTotal)}) tidak cocok dengan total GRN (${roundMoney(grnTotal)})`
    );
  }
  return { matchedTotal: roundMoney(grnTotal), discrepancy: 0 };
}

/**
 * UC-07 & BR-03: Validate inter-location stock transfer (Gudang <-> Toko).
 */
export function validateStockTransfer(params: {
  lokasiAsal: LokasiStok;
  lokasiTujuan: LokasiStok;
  qty: number;
  conversionFactor?: number;
  availableSourceStock: number;
  barangNama?: string;
}): { qtyDasar: number; remainingSourceStock: number } {
  const {
    lokasiAsal,
    lokasiTujuan,
    qty,
    conversionFactor = 1,
    availableSourceStock,
    barangNama = "barang",
  } = params;

  if (lokasiAsal !== "Gudang" && lokasiAsal !== "Toko") {
    throw new Error("Lokasi asal tidak valid");
  }
  if (lokasiTujuan !== "Gudang" && lokasiTujuan !== "Toko") {
    throw new Error("Lokasi tujuan tidak valid");
  }
  if (lokasiAsal === lokasiTujuan) {
    throw new Error("Lokasi asal dan lokasi tujuan tidak boleh sama");
  }

  const qtyDasar = calculateBaseQuantity(qty, conversionFactor);
  if (!Number.isFinite(availableSourceStock) || availableSourceStock < qtyDasar) {
    throw new Error(
      `Stok ${barangNama} di lokasi ${lokasiAsal} tidak mencukupi. Dibutuhkan ${qtyDasar}, tersedia ${availableSourceStock}`
    );
  }

  return {
    qtyDasar,
    remainingSourceStock: roundQty(availableSourceStock - qtyDasar),
  };
}

/**
 * BR-07: Format standardized monthly document number (KODE/MMYY/XXXXX).
 */
export function formatDocumentNumber(tipe: string, tanggal: Date, sequence: number): string {
  if (!tipe || !tipe.trim()) {
    throw new Error("Tipe dokumen wajib diisi");
  }
  if (!Number.isInteger(sequence) || sequence <= 0) {
    throw new Error("Nomor urut dokumen harus bilangan bulat positif");
  }
  const month = (tanggal.getMonth() + 1).toString().padStart(2, "0");
  const year = tanggal.getFullYear().toString().slice(-2);
  const nomor = sequence.toString().padStart(5, "0");
  return `${tipe.trim().toUpperCase()}/${month}${year}/${nomor}`;
}
