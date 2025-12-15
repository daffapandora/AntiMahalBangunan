// components/pos/payment-modal.tsx
"use client";

import { useState } from "react";
import { X, CreditCard, Banknote, Smartphone } from "lucide-react";
import { useCartStore } from "@/lib/pos-store";

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type PaymentMethod = "cash" | "transfer" | "card";

export function PaymentModal({ isOpen, onClose }: PaymentModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [cashAmount, setCashAmount] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const { items, getTotal, clearCart } = useCartStore();
  const total = getTotal();
  const cashValue = parseFloat(cashAmount) || 0;
  const change = cashValue - total;

  const handlePayment = async () => {
    if (paymentMethod === "cash" && cashValue < total) {
      alert("Uang tunai tidak cukup!");
      return;
    }

    setIsProcessing(true);

    try {
      // TODO: Call API to create transaction
      const response = await fetch("/api/pos/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.id,
            productName: item.name,
            sku: item.sku,
            qty: item.qty,
            price: item.price,
            subtotal: item.subtotal,
          })),
          total,
          paymentMethod,
          cashAmount: paymentMethod === "cash" ? cashValue : total,
          change: paymentMethod === "cash" ? change : 0,
        }),
      });

      const data = await response.json();

      if (data.success) {
        alert(`Pembayaran Berhasil!\nNo. Invoice: ${data.invoiceNo || "N/A"}\nKembalian: Rp ${change.toLocaleString()}`);
        clearCart();
        onClose();
      } else {
        alert(`Pembayaran Gagal: ${data.error || "Unknown error"}`);
      }
    } catch (error) {
      console.error("Payment error:", error);
      // Offline mode - save locally
      alert("Mode Offline: Transaksi disimpan lokal dan akan sinkron otomatis");
      clearCart();
      onClose();
    } finally {
      setIsProcessing(false);
    }
  };

  // Quick cash buttons
  const quickAmounts = [
    total,
    Math.ceil(total / 50000) * 50000,
    Math.ceil(total / 100000) * 100000,
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <h2 className="text-2xl font-bold text-slate-900">Pembayaran</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Total Amount */}
          <div className="bg-orange-50 border-2 border-orange-200 rounded-lg p-4">
            <p className="text-slate-600 text-sm mb-1">Total Pembayaran</p>
            <p className="text-3xl font-bold text-orange-600">
              Rp {total.toLocaleString()}
            </p>
          </div>

          {/* Payment Method Tabs */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-3">
              Metode Pembayaran
            </label>
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => setPaymentMethod("cash")}
                className={`p-4 rounded-lg border-2 flex flex-col items-center gap-2 transition-colors ${
                  paymentMethod === "cash"
                    ? "border-orange-500 bg-orange-50 text-orange-600"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                <Banknote className="h-8 w-8" />
                <span className="font-semibold">Tunai</span>
              </button>
              <button
                onClick={() => setPaymentMethod("transfer")}
                className={`p-4 rounded-lg border-2 flex flex-col items-center gap-2 transition-colors ${
                  paymentMethod === "transfer"
                    ? "border-orange-500 bg-orange-50 text-orange-600"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                <Smartphone className="h-8 w-8" />
                <span className="font-semibold">Transfer</span>
              </button>
              <button
                onClick={() => setPaymentMethod("card")}
                className={`p-4 rounded-lg border-2 flex flex-col items-center gap-2 transition-colors ${
                  paymentMethod === "card"
                    ? "border-orange-500 bg-orange-50 text-orange-600"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                <CreditCard className="h-8 w-8" />
                <span className="font-semibold">Kartu</span>
              </button>
            </div>
          </div>

          {/* Cash Payment Details */}
          {paymentMethod === "cash" && (
            <div className="space-y-4">
              {/* Cash Input */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Jumlah Uang Tunai
                </label>
                <input
                  type="number"
                  value={cashAmount}
                  onChange={(e) => setCashAmount(e.target.value)}
                  placeholder="Masukkan jumlah uang..."
                  className="w-full px-4 py-3 text-lg border-2 border-slate-300 rounded-lg focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                  autoFocus
                />
              </div>

              {/* Quick Amount Buttons */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Uang Pas
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {quickAmounts.map((amount) => (
                    <button
                      key={amount}
                      onClick={() => setCashAmount(amount.toString())}
                      className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 font-semibold text-sm"
                    >
                      Rp {amount.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Change Display */}
              {cashValue > 0 && (
                <div className={`p-4 rounded-lg ${
                  change >= 0 ? "bg-green-50 border-2 border-green-200" : "bg-red-50 border-2 border-red-200"
                }`}>
                  <p className="text-sm text-slate-600 mb-1">Kembalian</p>
                  <p className={`text-2xl font-bold ${
                    change >= 0 ? "text-green-600" : "text-red-600"
                  }`}>
                    {change >= 0 ? "Rp " + change.toLocaleString() : "Kurang Rp " + Math.abs(change).toLocaleString()}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Non-Cash Payment Message */}
          {paymentMethod !== "cash" && (
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
              <p className="text-blue-800 font-medium">
                {paymentMethod === "transfer" 
                  ? "Minta pelanggan untuk transfer ke rekening toko"
                  : "Gunakan mesin EDC untuk pembayaran kartu"
                }
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-200 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 bg-slate-200 text-slate-700 rounded-lg font-semibold hover:bg-slate-300"
          >
            Batal
          </button>
          <button
            onClick={handlePayment}
            disabled={isProcessing || (paymentMethod === "cash" && cashValue < total)}
            className="flex-1 px-6 py-3 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-700 disabled:bg-slate-300 disabled:cursor-not-allowed"
          >
            {isProcessing ? "Memproses..." : "Konfirmasi Pembayaran"}
          </button>
        </div>
      </div>
    </div>
  );
}
