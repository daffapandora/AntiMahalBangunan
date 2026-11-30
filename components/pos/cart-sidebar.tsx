// components/pos/cart-sidebar.tsx
"use client";

import { useState } from "react";
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  User,
  Percent,
  CreditCard,
  PauseCircle,
  PlayCircle,
  Clock,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useCartStore } from "@/lib/pos-store";
import { ProductImage } from "@/components/ui/product-image";

interface CartSidebarProps {
  onCheckout: () => void;
}

export function CartSidebar({ onCheckout }: CartSidebarProps) {
  const {
    items,
    heldCarts,
    holdCurrentCart,
    resumeHeldCart,
    deleteHeldCart,
    updateQty,
    removeItem,
    clearCart,
    getSubtotal,
    getTax,
    getTotal,
    discount,
    setDiscount,
    customerName,
    setCustomerName,
  } = useCartStore();

  const [discountInput, setDiscountInput] = useState(discount.toString());
  const [showHeldList, setShowHeldList] = useState(false);

  const subtotal = getSubtotal();
  const tax = getTax();
  const total = getTotal();
  const maxDiscount = subtotal + tax;

  const handleDiscountChange = (value: string) => {
    setDiscountInput(value);
    const numValue = parseFloat(value) || 0;
    setDiscount(numValue);
  };

  return (
    <aside className="w-full lg:w-[380px] xl:w-[400px] bg-white border-l border-slate-200/80 flex flex-col h-full shrink-0">
      {/* Header */}
      <div className="px-5 py-4 flex items-center justify-between border-b border-slate-200/80 bg-white">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
            <ShoppingCart className="h-4 w-4 stroke-[1.75]" />
          </div>
          <div>
            <h2 className="font-semibold text-sm text-slate-900 tracking-tight">
              Keranjang
            </h2>
            <p className="text-[11px] text-slate-400">
              {items.length} material terpilih
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {heldCarts.length > 0 && (
            <button
              onClick={() => setShowHeldList(!showHeldList)}
              className="px-2 py-1 rounded-lg text-xs font-medium bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1 transition-colors cursor-pointer"
              title="Lihat Nota Ditahan"
            >
              <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
              <span>{heldCarts.length} Tahan</span>
              {showHeldList ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
          )}
          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold tabular-nums">
            {items.reduce((sum, item) => sum + item.qty, 0)} item
          </span>
        </div>
      </div>

      {/* Held Carts Dropdown */}
      {heldCarts.length > 0 && showHeldList && (
        <div className="bg-amber-50/70 border-b border-amber-200/80 p-3 space-y-2 max-h-48 overflow-y-auto animate-in slide-in-from-top-1 duration-150">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-900">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-amber-700" />
              Daftar Nota Ditahan
            </span>
            <span className="text-amber-700 font-normal text-[11px]">
              {heldCarts.length} transaksi
            </span>
          </div>
          {heldCarts.map((held) => {
            const heldTotal = held.items.reduce((s, it) => s + it.subtotal, 0);
            return (
              <div
                key={held.id}
                className="bg-white rounded-xl p-2.5 border border-amber-200/80 flex items-center justify-between gap-2 shadow-2xs"
              >
                <div className="min-w-0">
                  <p className="font-medium text-xs text-slate-900 truncate">
                    {held.customerName || "Pelanggan Umum"}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono">
                    {held.createdAt} • Rp {heldTotal.toLocaleString("id-ID")}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => {
                      resumeHeldCart(held.id);
                      setShowHeldList(false);
                    }}
                    className="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <PlayCircle className="h-3 w-3" />
                    Buka
                  </button>
                  <button
                    onClick={() => deleteHeldCart(held.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-50/40">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-6">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mb-3 text-slate-400">
              <ShoppingCart className="h-5 w-5 stroke-[1.5]" />
            </div>
            <p className="text-slate-700 font-medium text-xs sm:text-sm">
              Keranjang masih kosong
            </p>
            <p className="text-slate-400 text-xs mt-1 max-w-[220px]">
              Klik produk pada katalog atau tekan <kbd className="px-1 py-0.5 bg-slate-200 rounded text-[10px] font-mono">F2</kbd> untuk mencari material.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl p-3 border border-slate-200/70 shadow-2xs transition-all hover:border-slate-300"
            >
              <div className="flex gap-3">
                <div className="shrink-0 w-11 h-11">
                  <ProductImage
                    src={item.image}
                    alt={item.name}
                    className="aspect-square rounded-lg"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-1">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900 text-xs leading-snug truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                        Rp {item.price.toLocaleString("id-ID")}{" "}
                        <span className="text-[10px]">/{item.unit}</span>
                      </p>
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded-md transition-colors cursor-pointer"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Quantity Stepper & Subtotal */}
                  <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100">
                    <div className="flex items-center bg-slate-100 rounded-lg p-0.5">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, item.qty - 1)}
                        className="w-6 h-6 flex items-center justify-center text-slate-600 hover:bg-white hover:text-slate-900 rounded-md transition-all cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-7 text-center font-semibold text-slate-900 text-xs tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, item.qty + 1)}
                        className="w-6 h-6 flex items-center justify-center text-slate-600 hover:bg-white hover:text-slate-900 rounded-md transition-all cursor-pointer disabled:opacity-40"
                        disabled={item.qty >= item.stock}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <span className="font-semibold text-slate-900 text-xs tabular-nums">
                      Rp {item.subtotal.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Cart Summary & Checkout */}
      {items.length > 0 && (
        <div className="border-t border-slate-200/80 bg-white p-4 space-y-3">
          {/* Customer & Discount inputs */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-medium text-slate-500 flex items-center gap-1 mb-1">
                <User className="h-3 w-3 text-slate-400" />
                Pelanggan
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Umum..."
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50/80 border border-slate-200 rounded-lg focus:bg-white focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 text-slate-900 transition-all"
              />
            </div>
            <div>
              <label className="text-[10px] font-medium text-slate-500 flex items-center gap-1 mb-1">
                <Percent className="h-3 w-3 text-slate-400" />
                Diskon (Rp)
              </label>
              <input
                type="number"
                value={discountInput}
                onChange={(e) => handleDiscountChange(e.target.value)}
                placeholder="0"
                min="0"
                max={maxDiscount}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50/80 border border-slate-200 rounded-lg focus:bg-white focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 text-slate-900 tabular-nums transition-all"
              />
            </div>
          </div>

          {/* Breakdown */}
          <div className="space-y-1 pt-1.5 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium text-slate-700">
                Rp {subtotal.toLocaleString("id-ID")}
              </span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>PPN (11%)</span>
              <span className="tabular-nums font-medium text-slate-700">
                Rp {tax.toLocaleString("id-ID")}
              </span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Diskon Toko</span>
                <span className="tabular-nums font-medium">
                  - Rp {discount.toLocaleString("id-ID")}
                </span>
              </div>
            )}
          </div>

          {/* Grand Total Row */}
          <div className="pt-2 border-t border-slate-100 flex items-baseline justify-between">
            <span className="text-xs font-medium text-slate-500">Total Pembayaran</span>
            <span className="text-xl font-bold text-slate-900 tabular-nums tracking-tight">
              Rp {total.toLocaleString("id-ID")}
            </span>
          </div>

          {/* Checkout CTA */}
          <div className="space-y-2 pt-1">
            <button
              onClick={onCheckout}
              className="w-full bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white py-2.5 px-4 rounded-xl font-medium text-xs sm:text-sm transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <CreditCard className="h-4 w-4" />
              <span>Bayar Transaksi</span>
              <kbd className="ml-1 px-1.5 py-0.5 bg-white/20 text-white rounded text-[10px] font-mono font-medium">
                F8
              </kbd>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => holdCurrentCart()}
                className="py-1.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                title="Tahan transaksi saat ini (F9)"
              >
                <PauseCircle className="h-3.5 w-3.5" />
                <span>Tahan (F9)</span>
              </button>
              <button
                type="button"
                onClick={clearCart}
                className="py-1.5 px-3 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Kosongkan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
