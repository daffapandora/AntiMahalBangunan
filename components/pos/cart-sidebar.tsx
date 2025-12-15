// components/pos/cart-sidebar.tsx
"use client";

import { ShoppingCart, Plus, Minus, Trash2 } from "lucide-react";
import { useCartStore } from "@/lib/pos-store";

interface CartSidebarProps {
  onCheckout: () => void;
}

export function CartSidebar({ onCheckout }: CartSidebarProps) {
  const { items, updateQty, removeItem, clearCart, getSubtotal, getTax, getTotal } = useCartStore();

  const subtotal = getSubtotal();
  const tax = getTax();
  const total = getTotal();

  return (
    <div className="w-[35%] bg-white border-l border-slate-200 flex flex-col">
      {/* Cart Header */}
      <div className="bg-orange-600 text-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5" />
          <h2 className="font-bold text-lg">Keranjang</h2>
        </div>
        <span className="bg-white text-orange-600 px-2 py-1 rounded-full font-bold text-sm">
          {items.length}
        </span>
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto p-4">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-6">
            <ShoppingCart className="h-16 w-16 text-slate-300 mb-4" />
            <p className="text-slate-500 font-medium">Keranjang Kosong</p>
            <p className="text-slate-400 text-sm mt-1">Tambahkan produk dari katalog</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-slate-50 rounded-lg p-3 border border-slate-200"
              >
                {/* Item Info */}
                <div className="flex justify-between items-start mb-2">
                  <div className="flex-1 pr-2">
                    <p className="font-semibold text-slate-900 text-sm leading-tight">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{item.sku}</p>
                  </div>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="text-red-500 hover:text-red-700 p-1"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Price & Quantity Controls */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 bg-white rounded-lg border border-slate-300">
                    <button
                      onClick={() => updateQty(item.id, item.qty - 1)}
                      className="p-1.5 hover:bg-slate-100 rounded-l-lg"
                    >
                      <Minus className="h-4 w-4 text-slate-600" />
                    </button>
                    <span className="px-3 py-1 font-bold text-slate-900 min-w-[40px] text-center">
                      {item.qty}
                    </span>
                    <button
                      onClick={() => updateQty(item.id, item.qty + 1)}
                      className="p-1.5 hover:bg-slate-100 rounded-r-lg"
                      disabled={item.qty >= item.stock}
                    >
                      <Plus className="h-4 w-4 text-slate-600" />
                    </button>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">
                      @Rp {item.price.toLocaleString()}
                    </p>
                    <p className="font-bold text-orange-600">
                      Rp {item.subtotal.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cart Summary */}
      {items.length > 0 && (
        <div className="border-t border-slate-200 p-4 space-y-4">
          {/* Totals */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Subtotal</span>
              <span className="font-semibold text-slate-900">
                Rp {subtotal.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">PPN 11%</span>
              <span className="font-semibold text-slate-900">
                Rp {tax.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-lg border-t pt-2">
              <span className="font-bold text-slate-900">Total</span>
              <span className="font-bold text-orange-600">
                Rp {total.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2">
            <button
              onClick={onCheckout}
              className="w-full bg-orange-600 text-white py-3 rounded-lg font-bold hover:bg-orange-700 transition-colors"
            >
              BAYAR
            </button>
            <button
              onClick={clearCart}
              className="w-full bg-slate-200 text-slate-700 py-2 rounded-lg font-semibold hover:bg-slate-300 transition-colors text-sm"
            >
              Kosongkan Keranjang
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
