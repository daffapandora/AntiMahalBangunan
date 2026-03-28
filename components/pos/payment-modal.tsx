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

  const handlePayment = async () => {
    if (paymentMethod === "cash" && cashValue < total) {
      setError("Uang tunai tidak cukup!");
      return;
    }

    setError(null);
    setIsProcessing(true);

    try {
      // Prepare checkout payload
      const response = await fetch("/api/pos/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.id,
            unitId: item.unitId || item.id,
            unitName: item.unit,
            quantity: item.qty,
            priceAtTime: item.price,
            conversionFactor: item.conversionFactor || 1,
          })),
          subtotal: subtotal,
          discount: discount,
          total: total,
          cash: paymentMethod === "cash" ? cashValue : total,
          change: paymentMethod === "cash" ? change : 0,
          customerName: customerName || null,
          notes: `Payment method: ${paymentMethodLabels[paymentMethod]}`,
        }),
      });

      const data = await response.json();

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
        setError(data.error || "Pembayaran gagal");
      }
    } catch (err) {
      setError("Tidak dapat memproses pembayaran. Periksa koneksi internet.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCloseReceipt = () => {
    setShowReceipt(false);
    setReceiptData(null);
    onClose();
  };

  // Quick cash buttons
  const quickAmounts = [
    total,
    Math.ceil(total / 50000) * 50000,
    Math.ceil(total / 100000) * 100000,
  ].filter((amount, index, self) => self.indexOf(amount) === index);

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
          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4 text-red-700 text-sm font-medium">
              {error}
            </div>
          )}

          {/* Total Amount */}
          <div className="bg-orange-50 border-2 border-orange-200 rounded-lg p-4">
            <p className="text-slate-600 text-sm mb-1">Total Pembayaran</p>
            <p className="text-3xl font-bold text-orange-600">
              Rp {total.toLocaleString("id-ID")}
            </p>
            {discount > 0 && (
              <p className="text-sm text-green-600 mt-1">
                (Sudah termasuk diskon Rp {discount.toLocaleString("id-ID")})
              </p>
            )}
          </div>

          {/* Payment Method Tabs */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-3">
              Metode Pembayaran
            </label>
            <div className="grid grid-cols-4 gap-2">
              <button
                onClick={() => setPaymentMethod("cash")}
                className={`p-3 rounded-lg border-2 flex flex-col items-center gap-1.5 transition-colors ${paymentMethod === "cash"
                  ? "border-orange-500 bg-orange-50 text-orange-600"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
              >
                <Banknote className="h-6 w-6" />
                <span className="font-semibold text-xs">Tunai</span>
              </button>
              <button
                onClick={() => setPaymentMethod("transfer")}
                className={`p-3 rounded-lg border-2 flex flex-col items-center gap-1.5 transition-colors ${paymentMethod === "transfer"
                  ? "border-orange-500 bg-orange-50 text-orange-600"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
              >
                <Smartphone className="h-6 w-6" />
                <span className="font-semibold text-xs">Transfer</span>
              </button>
              <button
                onClick={() => setPaymentMethod("card")}
                className={`p-3 rounded-lg border-2 flex flex-col items-center gap-1.5 transition-colors ${paymentMethod === "card"
                  ? "border-orange-500 bg-orange-50 text-orange-600"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
              >
                <CreditCard className="h-6 w-6" />
                <span className="font-semibold text-xs">Kartu</span>
              </button>
              <button
                onClick={() => setPaymentMethod("qris")}
                className={`p-3 rounded-lg border-2 flex flex-col items-center gap-1.5 transition-colors ${paymentMethod === "qris"
                  ? "border-orange-500 bg-orange-50 text-orange-600"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
              >
                <QrCode className="h-6 w-6" />
                <span className="font-semibold text-xs">QRIS</span>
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
                  onChange={(e) => {
                    setCashAmount(e.target.value);
                    setError(null);
                  }}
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
                      onClick={() => {
                        setCashAmount(amount.toString());
                        setError(null);
                      }}
                      className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 font-semibold text-sm"
                    >
                      Rp {amount.toLocaleString("id-ID")}
                    </button>
                  ))}
                </div>
              </div>

              {/* Change Display */}
              {cashValue > 0 && (
                <div className={`p-4 rounded-lg ${change >= 0 ? "bg-green-50 border-2 border-green-200" : "bg-red-50 border-2 border-red-200"
                  }`}>
                  <p className="text-sm text-slate-600 mb-1">Kembalian</p>
                  <p className={`text-2xl font-bold ${change >= 0 ? "text-green-600" : "text-red-600"
                    }`}>
                    {change >= 0 ? "Rp " + change.toLocaleString("id-ID") : "Kurang Rp " + Math.abs(change).toLocaleString("id-ID")}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Non-Cash Payment Message */}
          {paymentMethod === "transfer" && (
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
              <p className="text-blue-800 font-medium text-sm">
                Minta pelanggan untuk transfer ke rekening toko
              </p>
              <div className="mt-3 p-3 bg-white rounded-lg border border-blue-200">
                <p className="text-xs text-slate-500">Bank BCA</p>
                <p className="font-bold text-slate-900">1234567890</p>
                <p className="text-xs text-slate-500 mt-1">a.n. Anti Mahal Bangunan</p>
              </div>
            </div>
          )}

          {paymentMethod === "card" && (
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
              <p className="text-blue-800 font-medium">
                Gunakan mesin EDC untuk pembayaran kartu
              </p>
            </div>
          )}

          {paymentMethod === "qris" && (
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4 text-center">
              <p className="text-blue-800 font-medium mb-3">
                Scan QR Code untuk pembayaran
              </p>
              {/* Placeholder QR Code */}
              <div className="inline-block p-4 bg-white rounded-lg border-2 border-slate-200">
                <div className="w-40 h-40 bg-slate-100 flex items-center justify-center rounded">
                  <QrCode className="h-20 w-20 text-slate-400" />
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-3">
                QR Code akan ter-generate otomatis setelah integrasi payment gateway
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-200 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 bg-slate-200 text-slate-700 rounded-lg font-semibold hover:bg-slate-300"
            disabled={isProcessing}
          >
            Batal
          </button>
          <button
            onClick={handlePayment}
            disabled={isProcessing || (paymentMethod === "cash" && cashValue < total)}
            className="flex-1 px-6 py-3 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-700 disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Memproses...
              </>
            ) : (
              "Konfirmasi Pembayaran"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
