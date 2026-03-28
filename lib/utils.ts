// lib/utils.ts
// Utility functions with Indonesian locale formatting

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ============================================
// FORMAT ANGKA INDONESIA
// ============================================

/**
 * Format angka ke Rupiah Indonesia (titik ribuan, koma desimal)
 * 1042020.50 → "1.042.020,50"
 */
export function formatRupiah(value: number | string, decimals = 0): string {
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "0";
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

/**
 * Format angka ke Rupiah dengan prefix "Rp"
 * 1042020 → "Rp 1.042.020"
 */
export function formatCurrency(value: number | string, decimals = 0): string {
  return `Rp ${formatRupiah(value, decimals)}`;
}

/**
 * Format quantity - tampilkan desimal hanya jika ada
 * 1.00 → "1", 0.70 → "0,70"
 */
export function formatQty(value: number | string): string {
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "0";
  return num % 1 === 0
    ? num.toFixed(0)
    : formatRupiah(num, 2);
}

/**
 * Format number biasa (tanpa desimal default)
 */
export function formatNumber(value: number | string): string {
  return formatRupiah(value, 0);
}

// ============================================
// FORMAT TANGGAL INDONESIA
// ============================================

/**
 * Format tanggal DD/MM/YYYY
 */
export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "-";
  const day = d.getDate().toString().padStart(2, "0");
  const month = (d.getMonth() + 1).toString().padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Format tanggal + jam DD/MM/YYYY HH:mm
 */
export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "-";
  const dateStr = formatDate(d);
  const hours = d.getHours().toString().padStart(2, "0");
  const minutes = d.getMinutes().toString().padStart(2, "0");
  return `${dateStr} ${hours}:${minutes}`;
}

/**
 * Parse tanggal Indonesia "DD/MM/YYYY" ke Date object
 */
export function parseIndonesianDate(dateStr: string): Date | null {
  const parts = dateStr.split("/");
  if (parts.length !== 3) return null;
  const [day, month, year] = parts.map(Number);
  const d = new Date(year, month - 1, day);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Get today as YYYY-MM-DD (for input[type=date])
 */
export function getTodayISO(): string {
  const now = new Date();
  return now.toISOString().split("T")[0];
}

/**
 * Get first day of current month as YYYY-MM-DD
 */
export function getFirstDayOfMonthISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, "0")}-01`;
}

// ============================================
// PARSE UTILS
// ============================================

/**
 * Parse Indonesian formatted number string to number
 * "1.042.020,50" → 1042020.50
 */
export function parseRupiahInput(value: string): number {
  if (!value) return 0;
  // Remove dots (thousand separator), replace comma with decimal point
  const cleaned = value.replace(/\./g, "").replace(",", ".");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

// ============================================
// GENERAL UTILS
// ============================================

/**
 * Truncate string with ellipsis
 */
export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 3) + "...";
}

/**
 * Delay/sleep utility
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
