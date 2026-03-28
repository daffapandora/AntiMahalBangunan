// components/pos/cart-sidebar.tsx
"use client";

import { useState } from "react";
import { ShoppingCart, Plus, Minus, Trash2, Package2, User, Percent, CreditCard } from "lucide-react";
import { useCartStore } from "@/lib/pos-store";

interface CartSidebarProps {
  onCheckout: () => void;
}

export function CartSidebar({ onCheckout }: CartSidebarProps) {
  const {
    items,
    updateQty,
    removeItem,
    clearCart,
    getSubtotal,
    getTax,
    getTotal,
    discount,
    setDiscount,
    customerName,
    setCustomerName
  } = useCartStore();

  const [discountInput, setDiscountInput] = useState(discount.toString());

  const subtotal = getSubtotal();
  const tax = getTax();
  const total = getTotal();

  const handleDiscountChange = (value: string) => {
    setDiscountInput(value);
    const numValue = parseFloat(value) || 0;
    setDiscount(numValue);
  };

  return (
    <div className="w-full lg:w-[400px] xl:w-[450px] bg-white border-l border-slate-200 flex flex-col h-full">
      {/* Cart Header */}
      <div className="bg-slate-800 text-white px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-white/10 p-2 rounded-lg">
            <ShoppingCart className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold text-lg">Keranjang Belanja</h2>
            <p className="text-xs text-slate-400">{items.length} item ditambahkan</p>
          </div>
        </div>
        <span className="bg-emerald-500 text-white px-3 py-1.5 rounded-full font-bold text-sm">
          {items.length}
        </span>
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <div className="bg-slate-200 p-8 rounded-2xl mb-4">
              <ShoppingCart className="h-16 w-16 text-slate-400 mx-auto" />
            </div>
            <p className="text-slate-700 font-bold text-lg">Keranjang Masih Kosong</p>
            <p className="text-slate-500 text-sm mt-2 max-w-xs">
              Klik produk di sebelah kiri untuk menambahkan ke keranjang
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl p-4 border border-slate-200 hover:border-slate-300 transition-all shadow-sm"
              >
                <div className="flex gap-3">
                  {/* Product Image */}
                  <div className="shrink-0 w-16 h-16 bg-slate-100 rounded-lg flex items-center justify-center overflow-hidden">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package2 className="h-8 w-8 text-slate-400" />
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="flex-1 min-w-0">
                    {/* Name and Delete */}
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1 pr-2">
                        <p className="font-bold text-slate-900 text-sm leading-snug line-clamp-2">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500 mt-1 font-medium">
                          {item.unit}
                        </p>
                      </div>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="shrink-0 text-red-500 hover:text-white hover:bg-red-500 p-1.5 rounded-lg transition-all"
                        title="Hapus item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Price Info */}
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs text-slate-600">
                        Rp {item.price.toLocaleString("id-ID")} / {item.unit}
                      </p>
                      <p className="font-bold text-slate-800 text-base">
                        Rp {item.subtotal.toLocaleString("id-ID")}
                      </p>
                    </div>

                    {/* Quantity Controls */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 bg-slate-100 rounded-lg border border-slate-200">
                        <button
                          onClick={() => updateQty(item.id, item.qty - 1)}
                          className="p-2 hover:bg-slate-700 hover:text-white rounded-l-lg transition-all"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-4 py-1.5 font-bold text-slate-900 min-w-12 text-center text-sm">
                          {item.qty}
                        </span>
                        <button
                          onClick={() => updateQty(item.id, item.qty + 1)}
                          className="p-2 hover:bg-slate-700 hover:text-white rounded-r-lg transition-all disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-slate-600"
                          disabled={item.qty >= item.stock}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500">
                        Stok: <span className="font-semibold text-slate-700">{item.stock}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cart Summary */}
      {items.length > 0 && (
        <div className="border-t border-slate-200 bg-white p-5 space-y-4">
          {/* Customer Name Input */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-600 flex items-center gap-1">
              <User className="h-3 w-3" />
              Nama Pelanggan (Opsional)
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Masukkan nama pelanggan..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-slate-500 focus:ring-2 focus:ring-slate-200 transition-all text-slate-900"
            />
          </div>

          {/* Discount Input */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-600 flex items-center gap-1">
              <Percent className="h-3 w-3" />
              Diskon (Rp)
            </label>
            <input
              type="number"
              value={discountInput}
              onChange={(e) => handleDiscountChange(e.target.value)}
              placeholder="0"
              min="0"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-slate-500 focus:ring-2 focus:ring-slate-200 transition-all text-slate-900"
            />
          </div>

          {/* Totals */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600 font-medium">Subtotal</span>
              <span className="font-bold text-slate-900">
                Rp {subtotal.toLocaleString("id-ID")}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600 font-medium">PPN 11%</span>
              <span className="font-bold text-slate-900">
                Rp {tax.toLocaleString("id-ID")}
              </span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-emerald-600 font-medium">Diskon</span>
                <span className="font-bold text-emerald-600">
                  - Rp {discount.toLocaleString("id-ID")}
                </span>
              </div>
            )}
            <div className="flex justify-between text-xl pt-3 border-t-2 border-slate-200">
              <span className="font-bold text-slate-900">Total</span>
              <span className="font-bold text-slate-800">
                Rp {total.toLocaleString("id-ID")}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3 pt-2">
            <button
              onClick={onCheckout}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-4 rounded-xl font-bold transition-all shadow-lg text-base flex items-center justify-center gap-2"
            >
              <CreditCard className="h-5 w-5" />
              BAYAR SEKARANG
            </button>
            <button
              onClick={clearCart}
              className="w-full bg-slate-100 text-slate-700 py-3 rounded-xl font-semibold hover:bg-slate-200 transition-all text-sm border border-slate-200"
            >
              Kosongkan Keranjang
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
