// components/pos/open-shift-modal.tsx
"use client";

import { useState } from "react";
import { Clock, DollarSign } from "lucide-react";

interface OpenShiftModalProps {
  onOpenShift: (initialCash: number) => void;
}

export function OpenShiftModal({ onOpenShift }: OpenShiftModalProps) {
  const [initialCash, setInitialCash] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(initialCash) || 0;
    if (amount < 0) {
      alert("Jumlah modal awal tidak valid");
      return;
    }
    onOpenShift(amount);
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-orange-500 to-orange-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
        {/* Icon */}
        <div className="bg-orange-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
          <Clock className="h-8 w-8 text-orange-600" />
        </div>

        {/* Title */}
        <h1 className="text-2xl font-bold text-center text-slate-900 mb-2">
          Buka Shift Kasir
        </h1>
        <p className="text-center text-slate-600 mb-8">
          Masukkan modal awal untuk memulai shift baru
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Modal Awal Kasir
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input
                type="number"
                value={initialCash}
                onChange={(e) => setInitialCash(e.target.value)}
                placeholder="Contoh: 500000"
                className="w-full pl-10 pr-4 py-3 text-lg border-2 border-slate-300 rounded-lg focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                autoFocus
                required
                min="0"
                step="1000"
              />
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Modal awal yang tersedia di laci kasir (uang kembalian)
            </p>
          </div>

          {/* Quick Amounts */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Pilihan Cepat
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[100000, 500000, 1000000].map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => setInitialCash(amount.toString())}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 font-semibold text-sm"
                >
                  {amount / 1000}k
                </button>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full bg-orange-600 text-white py-3 rounded-lg font-bold text-lg hover:bg-orange-700 transition-colors"
          >
            Buka Shift
          </button>
        </form>

        {/* Info */}
        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-xs text-blue-800">
            <strong>Catatan:</strong> Modal awal akan dicatat dan dibandingkan dengan saldo akhir saat tutup shift
          </p>
        </div>
      </div>
    </div>
  );
}
