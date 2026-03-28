// lib/types.ts
// Shared TypeScript types for AntiMahal Bangunan ERP

import type { AksesLevel } from "@prisma/client";

// Re-export Prisma enums for frontend use
export { AksesLevel } from "@prisma/client";

// ============================================
// SESSION & AUTH
// ============================================

export interface SessionUser {
  id: number;
  loginId: string;
  namaLogin: string;
  aksesLevel: AksesLevel;
}

export interface LoginCredentials {
  loginId: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  user?: SessionUser;
  accessToken?: string;
  error?: string;
}

// ============================================
// API RESPONSE ENVELOPE
// ============================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  meta?: PaginationMeta;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: Array<{ field: string; message: string }>;
  };
}

export interface PaginationMeta {
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

// ============================================
// QUERY PARAMS
// ============================================

export interface ListParams {
  page?: number;
  perPage?: number;
  search?: string;
  status?: "aktif" | "nonaktif" | "semua";
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

// ============================================
// MASTER DATA TYPES
// ============================================

export interface KategoriForm {
  kode: string;
  nama: string;
  keterangan?: string;
}

export interface SatuanForm {
  kode: string;
  nama: string;
  konversi: number;
  keterangan?: string;
}

export interface BarangForm {
  kode: string;
  nama: string;
  kategoriId: number;
  satuanId: number;
  hargaBeli: number;
  margin: number;
  het: number;
  hargaMini: number;
  minStok: number;
  lokasi?: string;
  barcode?: string;
  keterangan?: string;
}

export interface SupplierForm {
  kode: string;
  nama: string;
  alamat?: string;
  top: number;
  noTelp1?: string;
  noTelp2?: string;
  noFax1?: string;
  noFax2?: string;
  email?: string;
  namaCp?: string;
}

export interface CustomerForm {
  kode: string;
  nama: string;
  alamat?: string;
  noTelp1?: string;
  noTelp2?: string;
  top: number;
  plafond: number;
  jenisHarga: "Normal" | "Khusus" | "Grosir";
  keterangan?: string;
}

export interface KasBankForm {
  kode: string;
  nama: string;
  tipe: "Kas" | "Bank";
  noRekening?: string;
  namaBank?: string;
  saldoAwal: number;
}

export interface AkunForm {
  kode: string;
  nama: string;
  tipe: "Aktiva" | "Pasiva" | "Modal" | "Pendapatan" | "Biaya";
  keterangan?: string;
}

export interface PegawaiForm {
  kode: string;
  nama: string;
  tglMasuk?: string;
  jabatan: "KepalaGudang" | "Sales" | "Admin";
  alamat?: string;
  noTelp1?: string;
  noTelp2?: string;
  keterangan?: string;
}

export interface RelasiForm {
  kode: string;
  nama: string;
  alamat?: string;
  noTelp?: string;
  tipe: "Perorangan" | "Perusahaan";
}

export interface UserForm {
  loginId: string;
  namaLogin: string;
  password?: string;
  aksesLevel: AksesLevel;
}

// ============================================
// DASHBOARD
// ============================================

export interface DashboardKPI {
  totalPenjualanHariIni: number;
  jumlahTransaksiHariIni: number;
  totalPembelianHariIni: number;
  piutangJatuhTempo: { jumlah: number; nilai: number };
  hutangJatuhTempo: { jumlah: number; nilai: number };
  stokMinimumCount: number;
}

export interface DashboardChart {
  penjualan7Hari: Array<{ tanggal: string; total: number }>;
  top5Barang: Array<{ nama: string; qty: number; total: number }>;
  penjualanPerKategori: Array<{ kategori: string; total: number }>;
}

// ============================================
// TRANSACTION TYPES
// ============================================

export interface FakturJualItem {
  barangId: number;
  satuanId: number;
  qty: number;
  harga: number;
  diskonPersen: number;
  total: number;
  keterangan?: string;
}

export interface FakturJualPayload {
  tanggal: string;
  customerId: number;
  soId?: number;
  salesId?: number;
  tipeBayar: "Tunai" | "Piutang" | "BayarDitempat" | "Debit";
  kasBankId?: number;
  items: FakturJualItem[];
  subtotal: number;
  diskon: number;
  total: number;
  titipan: number;
  bayar: number;
  keterangan?: string;
}

export interface POItem {
  barangId: number;
  satuanId: number;
  qty: number;
  harga: number;
  diskon: number;
  total: number;
}

export interface POPayload {
  tanggal: string;
  supplierId: number;
  items: POItem[];
  keterangan?: string;
}

// ============================================
// LEGACY POS TYPES (kept for compatibility)
// ============================================

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  unitId: string;
  unitName: string;
  conversionFactor: number;
  sellPrice: number;
  quantity: number;
  subtotal: number;
  availableStock: number;
}

export interface CheckoutPayload {
  items: {
    productId: string;
    unitId: string;
    unitName: string;
    quantity: number;
    priceAtTime: number;
    conversionFactor: number;
  }[];
  subtotal: number;
  discount: number;
  total: number;
  cash: number;
  change: number;
  cashierId?: string;
  notes?: string;
}

export interface CheckoutResponse {
  success: boolean;
  invoiceNo?: string;
  transactionId?: string;
  error?: string;
  insufficientStock?: {
    productId?: string;
    productName: string;
    requested: number;
    available: number;
  }[];
}
