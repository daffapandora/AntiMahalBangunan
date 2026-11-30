// components/pos/payment-modal.tsx
"use client";

import { useState } from "react";
import { X, CreditCard, Banknote, Smartphone, QrCode, Loader2 } from "lucide-react";
import { useCartStore } from "@/lib/pos-store";
import { ReceiptModal } from "./receipt-modal";

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess?: () => void;
}

type PaymentMethod = "cash" | "transfer" | "card" | "qris";
type ApiPaymentType = "Tunai" | "Debit";

interface ReceiptData {
  invoiceNo: string;
  date: string;
  cashierName: string;
  customerName?: string;
  items: { name: string; qty: number; unit: string; price: number; subtotal: number }[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  cash: number;
  change: number;
  paymentMethod: string;
}

export function PaymentModal({ isOpen, onClose, onPaymentSuccess }: PaymentModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [cashAmount, setCashAmount] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { items, getTotal, getSubtotal, getTax, clearCart, discount, customerName } = useCartStore();
  const total = getTotal();
  const subtotal = getSubtotal();
  const tax = getTax();
  const cashValue = parseFloat(cashAmount) || 0;
  const change = cashValue - total;

  const paymentMethodLabels: Record<PaymentMethod, string> = {
    cash: "Tunai",
    transfer: "Transfer",
    card: "Kartu",
    qris: "QRIS"
  };

  const paymentTypeByMethod: Record<PaymentMethod, ApiPaymentType> = {
    cash: "Tunai",
    transfer: "Debit",
    card: "Debit",
    qris: "Debit",
  };

  const handlePayment = async () => {
    if (paymentMethod === "cash" && cashValue < total) {
      setError("Uang tunai tidak cukup!");
      return;
    }

    setError(null);
    setIsProcessing(true);

    try {
      const payload = {
        items: items.map((item) => ({
          productId: item.id,
          unitId: item.unitId || item.id,
          unitName: item.unit,
          quantity: item.qty,
          priceAtTime: item.price,
          conversionFactor: item.conversionFactor || 1,
        })),
        paymentType: paymentTypeByMethod[paymentMethod],
        subtotal: subtotal,
        discount: discount,
        total: total,
        cash: paymentMethod === "cash" ? cashValue : total,
        change: paymentMethod === "cash" ? change : 0,
        customerName: customerName || null,
        notes: `Metode bayar: ${paymentMethodLabels[paymentMethod]}`,
      };

      // Attempt checkout
      let response = await fetch("/api/pos/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      // Seamless auto-retry on 401 via /api/auth/refresh
      if (response.status === 401) {
        try {
          const refreshRes = await fetch("/api/auth/refresh", {
            method: "POST",
            credentials: "include",
          });
          if (refreshRes.ok) {
            response = await fetch("/api/pos/checkout", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify(payload),
            });
          }
        } catch {
          // Ignore refresh error and evaluate response below
        }
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 401) {
          setError("Sesi kasir telah berakhir. Silakan login kembali di tab baru tanpa menutup jendela ini agar keranjang tetap aman.");
        } else {
          setError(data.error || `Gagal memproses pembayaran (HTTP ${response.status})`);
        }
        return;
      }

      if (data.success) {
        // Prepare receipt data
        const receipt: ReceiptData = {
          invoiceNo: data.invoiceNo || `INV-${Date.now()}`,
          date: new Date().toLocaleString("id-ID"),
          cashierName: "Kasir",
          customerName: customerName || undefined,
          items: items.map((item) => ({
            name: item.name,
            qty: item.qty,
            unit: item.unit,
            price: item.price,
            subtotal: item.subtotal,
          })),
          subtotal: subtotal,
          tax: tax,
          discount: discount,
          total: total,
          cash: paymentMethod === "cash" ? cashValue : total,
          change: paymentMethod === "cash" ? Math.max(0, change) : 0,
          paymentMethod: paymentMethodLabels[paymentMethod],
        };

        setReceiptData(receipt);
        setShowReceipt(true);
        clearCart();
        // Trigger product refresh callback
        if (onPaymentSuccess) {
          onPaymentSuccess();
        }
      } else {
        setError(data.error || "Pembayaran gagal diproses");
      }
    } catch {
      setError("Tidak dapat menghubungi server. Periksa koneksi aplikasi.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCloseReceipt = () => {
    setShowReceipt(false);
    setReceiptData(null);
    onClose();
  };

  // Quick cash options
  const standardDenoms = [50000, 100000, 200000, 500000].filter((d) => d > total);
  const quickAmounts = Array.from(
    new Set([
      total,
      Math.ceil(total / 10000) * 10000,
      Math.ceil(total / 50000) * 50000,
      Math.ceil(total / 100000) * 100000,
      ...standardDenoms.slice(0, 2),
    ])
  )
    .filter((a) => a >= total)
    .sort((a, b) => a - b);

  if (!isOpen) return null;

  // Show receipt modal if payment successful
  if (showReceipt && receiptData) {
    return (
      <ReceiptModal
        isOpen={showReceipt}
        onClose={handleCloseReceipt}
        receiptData={receiptData}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto border border-slate-200/80 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/70 rounded-t-3xl">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-orange-100 text-orange-600">
                <CreditCard className="h-4 w-4" />
              </span>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">Pembayaran Kasir</h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Pilih metode pembayaran & masukkan nominal uang tunai</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-200/60 transition-all"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 flex-1">
          {/* Error Message */}
          {error && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-rose-800 text-xs flex items-start gap-3 animate-in shake duration-200">
              <span className="text-rose-500 font-bold text-base leading-none">⚠️</span>
              <div className="flex-1">
                <p className="font-semibold">{error}</p>
                {error.includes("Sesi") && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <a
                      href="/login"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs"
                    >
                      Buka Halaman Login ↗
                    </a>
                    <span className="text-[11px] text-rose-600">
                      (Login di tab baru, lalu kembali ke sini & klik &quot;Konfirmasi Pembayaran&quot;)
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Apple-grade Total Bill Display */}
          <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 rounded-2xl p-5 text-white border border-slate-800 shadow-lg">
            <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-orange-500/10 blur-2xl pointer-events-none" />
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Total Tagihan Belanja</span>
                <p className="text-3xl sm:text-4xl font-extrabold text-amber-300 font-mono tracking-tight mt-1">
                  Rp {total.toLocaleString("id-ID")}
                </p>
                {discount > 0 && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-950/80 border border-emerald-800/60 px-2 py-0.5 rounded-full mt-2">
                    Hemat: Rp {discount.toLocaleString("id-ID")}
                  </span>
                )}
              </div>
              <div className="text-right">
                <span className="text-[11px] font-medium text-slate-400 block">Jumlah Item</span>
                <span className="inline-block mt-1 px-2.5 py-1 bg-white/10 backdrop-blur-md rounded-xl font-bold text-white text-xs border border-white/10 font-mono">
                  {items.length} Barang ({items.reduce((s, i) => s + i.qty, 0)} unit)
                </span>
              </div>
            </div>
          </div>

          {/* Payment Method Segmented Control */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Metode Pembayaran
            </label>
            <div className="grid grid-cols-4 gap-2 p-1 bg-slate-100 rounded-2xl">
              <button
                type="button"
                onClick={() => setPaymentMethod("cash")}
                className={`py-2.5 px-2 rounded-xl flex flex-col items-center gap-1 transition-all ${
                  paymentMethod === "cash"
                    ? "bg-white text-slate-900 shadow-sm font-bold"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Banknote className="h-4 w-4 text-emerald-600" />
                <span className="text-xs">Tunai</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("transfer")}
                className={`py-2.5 px-2 rounded-xl flex flex-col items-center gap-1 transition-all ${
                  paymentMethod === "transfer"
                    ? "bg-white text-slate-900 shadow-sm font-bold"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Smartphone className="h-4 w-4 text-blue-600" />
                <span className="text-xs">Transfer</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("card")}
                className={`py-2.5 px-2 rounded-xl flex flex-col items-center gap-1 transition-all ${
                  paymentMethod === "card"
                    ? "bg-white text-slate-900 shadow-sm font-bold"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <CreditCard className="h-4 w-4 text-purple-600" />
                <span className="text-xs">Debit/EDC</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("qris")}
                className={`py-2.5 px-2 rounded-xl flex flex-col items-center gap-1 transition-all ${
                  paymentMethod === "qris"
                    ? "bg-white text-slate-900 shadow-sm font-bold"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <QrCode className="h-4 w-4 text-orange-600" />
                <span className="text-xs">QRIS</span>
              </button>
            </div>
          </div>

          {/* Cash Payment Details */}
          {paymentMethod === "cash" && (
            <div className="space-y-4 pt-1">
              {/* Cash Input */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Jumlah Uang Tunai Diterima
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-base font-mono">Rp</span>
                  <input
                    type="number"
                    value={cashAmount}
                    onChange={(e) => {
                      setCashAmount(e.target.value);
                      setError(null);
                    }}
                    placeholder={total.toString()}
                    className="w-full pl-12 pr-4 py-3 text-lg font-bold font-mono border border-slate-300 rounded-2xl focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/10 text-slate-900 transition-all outline-hidden bg-slate-50/50 focus:bg-white"
                    autoFocus
                  />
                </div>
              </div>

              {/* Quick Amount Buttons */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase">Pilihan Uang Pas & Bulat</span>
                  <span className="text-[11px] text-slate-400">Klik untuk langsung pilih</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {quickAmounts.map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => {
                        setCashAmount(amount.toString());
                        setError(null);
                      }}
                      className={`px-3 py-1.5 rounded-xl font-semibold text-xs border transition-all ${
                        cashValue === amount
                          ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {amount === total ? "✨ Uang Pas: " : ""}Rp {amount.toLocaleString("id-ID")}
                    </button>
                  ))}
                </div>
                {/* Delta additions */}
                <div className="flex items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-slate-400 mr-1">Tambah:</span>
                  {[10000, 20000, 50000, 100000].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() => {
                        const next = (cashValue || total) + delta;
                        setCashAmount(next.toString());
                        setError(null);
                      }}
                      className="px-2.5 py-1 bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50 text-[11px] font-semibold text-slate-600 rounded-lg transition-all"
                    >
                      +{delta >= 100000 ? "100rb" : delta >= 50000 ? "50rb" : delta >= 20000 ? "20rb" : "10rb"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Change Display */}
              {cashValue > 0 && (
                <div
                  className={`p-4 rounded-2xl border transition-all ${
                    change >= 0
                      ? "bg-emerald-50/80 border-emerald-200 text-emerald-950"
                      : "bg-rose-50/80 border-rose-200 text-rose-950"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider">
                        {change >= 0 ? "Kembalian Pelanggan" : "Uang Masih Kurang"}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {change >= 0 ? "Wajib diserahkan ke pembeli" : "Nominal belum mencukupi total belanja"}
                      </p>
                    </div>
                    <p className={`text-2xl font-extrabold font-mono ${change >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                      {change >= 0
                        ? `Rp ${change.toLocaleString("id-ID")}`
                        : `Kurang Rp ${Math.abs(change).toLocaleString("id-ID")}`}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Non-Cash Payment Message */}
          {paymentMethod === "transfer" && (
            <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4.5">
              <p className="text-blue-900 font-semibold text-xs">
                Rekening Transfer Toko AntiMahal Bangunan:
              </p>
              <div className="mt-3 p-3.5 bg-white rounded-xl border border-blue-200/80 shadow-xs">
                <p className="text-[11px] font-medium text-slate-400">Bank Central Asia (BCA)</p>
                <p className="font-bold text-slate-900 font-mono text-base tracking-wide">1234-5678-90</p>
                <p className="text-[11px] text-slate-500 mt-0.5">a.n. TB. Anti Mahal Bangunan</p>
              </div>
            </div>
          )}

          {paymentMethod === "card" && (
            <div className="bg-purple-50/70 border border-purple-200 rounded-2xl p-4.5">
              <p className="text-purple-900 font-medium text-xs leading-relaxed">
                Silakan gesek kartu Debit atau Kredit pada mesin EDC toko yang terhubung, pastikan struk EDC tercetak, lalu klik konfirmasi di bawah.
              </p>
            </div>
          )}

          {paymentMethod === "qris" && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-center">
              <p className="text-slate-800 font-semibold text-xs mb-3">
                Scan QRIS Dinamis Toko
              </p>
              <div className="bg-white p-4 rounded-2xl inline-block border border-slate-200 shadow-sm">
                <QrCode className="h-28 w-28 text-slate-800 mx-auto" />
              </div>
              <p className="text-[11px] text-slate-400 mt-3">
                Mendukung seluruh m-Banking (BCA, Mandiri, BRI) & e-Wallet (GoPay, OVO, ShopeePay, Dana)
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-100 bg-slate-50/70 rounded-b-3xl flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-5 py-3.5 bg-white text-slate-700 rounded-2xl font-semibold hover:bg-slate-100 border border-slate-200 transition-all text-xs"
            disabled={isProcessing}
          >
            Batal (ESC)
          </button>
          <button
            onClick={handlePayment}
            disabled={isProcessing || (paymentMethod === "cash" && cashValue < total)}
            className="flex-1 px-5 py-3.5 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-600/20 text-xs active:scale-[0.99]"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Memproses Pembayaran...</span>
              </>
            ) : (
              <span>Konfirmasi & Cetak Struk</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
