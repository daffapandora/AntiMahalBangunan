// components/pos/product-grid.tsx
"use client";

import { useState } from "react";
import { Package2, Plus, Minus, X, Check } from "lucide-react";
import { useCartStore } from "@/lib/pos-store";
import { toast } from "sonner";
import { ProductImage } from "@/components/ui/product-image";

interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  unitId: string;
  conversionFactor: number;
  price: number;
  stock: number;
  stockToko?: number;
  stockGudang?: number;
  totalStock?: number;
  image: string | null;
}

interface ProductGridProps {
  products: Product[];
}

export function ProductGrid({ products }: ProductGridProps) {
  const { addItemWithQuantity, items } = useCartStore();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);

  const getCartQty = (productId: string) => {
    return items.find((item) => item.id === productId)?.qty || 0;
  };

  const handleProductClick = (product: Product) => {
    if (product.price <= 0) {
      toast.error(`Produk "${product.name}" belum memiliki harga (Rp 0). Harap atur harga di Admin Panel terlebih dahulu.`);
      return;
    }
    setSelectedProduct(product);
    setQuantity(1);
  };

  const handleQuickAdd = (product: Product) => {
    if (product.price <= 0) {
      toast.error(`Produk "${product.name}" belum memiliki harga.`);
      return;
    }
    const currentInCart = getCartQty(product.id);
    if (currentInCart >= product.stock) {
      toast.error(`Stok "${product.name}" tidak mencukupi (${product.stock} ${product.unit}).`);
      return;
    }

    addItemWithQuantity(
      {
        id: product.id,
        name: product.name,
        sku: product.sku,
        price: product.price,
        unit: product.unit,
        unitId: product.unitId,
        conversionFactor: product.conversionFactor,
        stock: product.stock,
        image: product.image,
      },
      1
    );
    toast.success(`+1 ${product.name} dimasukkan ke keranjang.`);
  };

  const handleAddToCart = () => {
    if (selectedProduct) {
      addItemWithQuantity(
        {
          id: selectedProduct.id,
          name: selectedProduct.name,
          sku: selectedProduct.sku,
          price: selectedProduct.price,
          unit: selectedProduct.unit,
          unitId: selectedProduct.unitId,
          conversionFactor: selectedProduct.conversionFactor,
          stock: selectedProduct.stock,
          image: selectedProduct.image,
        },
        quantity
      );
      toast.success(`${quantity} ${selectedProduct.unit} ${selectedProduct.name} ditambahkan.`);
      setSelectedProduct(null);
      setQuantity(1);
    }
  };

  const handleCloseModal = () => {
    setSelectedProduct(null);
    setQuantity(1);
  };

  if (products.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-center">
        <div className="max-w-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
            <Package2 className="h-6 w-6 stroke-[1.5]" />
          </div>
          <h3 className="text-slate-800 text-sm font-semibold">Produk Tidak Ditemukan</h3>
          <p className="text-slate-400 text-xs mt-1">
            Gunakan kata kunci lain atau pilih kategori &quot;Semua&quot;.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex-1 overflow-y-auto p-4 sm:p-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
          {products.map((product) => {
            const inCart = getCartQty(product.id);
            const isOutOfStock = (product.stock || 0) <= 0;

            return (
              <div
                key={product.id}
                onClick={() => handleProductClick(product)}
                className={`group relative bg-white rounded-2xl border p-3 flex flex-col justify-between cursor-pointer transition-all duration-150 hover:shadow-xs active:scale-[0.99] ${
                  inCart > 0
                    ? "border-slate-900 ring-1 ring-slate-900/10"
                    : "border-slate-200/80 hover:border-slate-300"
                } ${isOutOfStock ? "opacity-50 pointer-events-none bg-slate-50" : ""}`}
              >
                {/* In Cart Indicator */}
                {inCart > 0 && (
                  <span className="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-md bg-slate-900 text-white font-medium text-[10px] tracking-tight shadow-xs">
                    {inCart} {product.unit}
                  </span>
                )}

                <div>
                  {/* Optimized Image with zero layout shift */}
                  <ProductImage
                    src={product.image}
                    alt={product.name}
                    category={product.category}
                    className="mb-2.5"
                  />

                  {/* Clean Visual Hierarchy (No Stacked Text Slop) */}
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                    <span className="font-medium tracking-tight truncate max-w-[65%]">
                      {product.category || "Umum"}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {product.sku || "PROD"}
                    </span>
                  </div>

                  <h4 className="font-medium text-slate-900 text-xs sm:text-sm line-clamp-2 leading-snug group-hover:text-slate-700 transition-colors">
                    {product.name}
                  </h4>
                </div>

                {/* Bottom Row: Price, Stock & Quick Add */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-end justify-between gap-1.5">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1">
                      <span className="text-slate-900 font-semibold text-sm sm:text-base tabular-nums">
                        Rp {(product.price || 0).toLocaleString("id-ID")}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        /{product.unit}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          (product.stock || 0) > 20
                            ? "bg-emerald-500"
                            : (product.stock || 0) > 0
                            ? "bg-amber-500"
                            : "bg-rose-500"
                        }`}
                      />
                      <span className="text-[10px] font-medium text-slate-500">
                        {(product.stock || 0) > 0 ? `${product.stock} tersedia` : "Habis"}
                      </span>
                    </div>
                  </div>

                  {/* 1-Tap Quick Add */}
                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuickAdd(product);
                    }}
                    className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-900 text-slate-700 hover:text-white active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer"
                    title="Tambah 1 ke keranjang"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Apple-grade Quantity & Preset Modal */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-100"
          onClick={handleCloseModal}
        >
          <div
            className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 relative border border-slate-200/80"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={handleCloseModal}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Product Summary */}
            <div className="flex gap-3.5 items-center mb-5 pb-4 border-b border-slate-100">
              <div className="w-14 h-14 shrink-0">
                <ProductImage
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                  category={selectedProduct.category}
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  {selectedProduct.category}
                </span>
                <h3 className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2 mt-0.5">
                  {selectedProduct.name}
                </h3>
                <p className="text-xs font-semibold text-slate-900 mt-1">
                  Rp {selectedProduct.price.toLocaleString("id-ID")}{" "}
                  <span className="text-[10px] text-slate-400 font-normal">
                    per {selectedProduct.unit}
                  </span>
                </p>
              </div>
            </div>

            {/* Bulk Quantity Presets */}
            <div className="mb-4">
              <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
                Preset Jumlah Bahan:
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 5, 10, 25, 50].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQuantity(Math.min(selectedProduct.stock, preset))}
                    className={`py-1.5 rounded-lg border text-xs font-medium transition-all ${
                      quantity === preset
                        ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                        : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700"
                    }`}
                  >
                    +{preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Stepper Input */}
            <div className="space-y-2 mb-5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-11 h-11 flex items-center justify-center bg-slate-100 hover:bg-slate-200 active:scale-95 rounded-xl font-medium text-slate-700 transition-all cursor-pointer"
                  disabled={quantity <= 1}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <div className="flex-1 relative">
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1;
                      setQuantity(Math.max(1, Math.min(selectedProduct.stock, val)));
                    }}
                    className="w-full text-center text-xl font-semibold text-slate-900 border border-slate-200 rounded-xl py-2 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 tabular-nums"
                    min="1"
                    max={selectedProduct.stock}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                    {selectedProduct.unit}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(selectedProduct.stock, quantity + 1))}
                  className="w-11 h-11 flex items-center justify-center bg-slate-100 hover:bg-slate-200 active:scale-95 rounded-xl font-medium text-slate-700 transition-all cursor-pointer"
                  disabled={quantity >= selectedProduct.stock}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                <span>Stok tersedia: {selectedProduct.stock} {selectedProduct.unit}</span>
                {selectedProduct.stockToko !== undefined && (
                  <span>
                    (Toko: {selectedProduct.stockToko} • Gudang: {selectedProduct.stockGudang})
                  </span>
                )}
              </div>
            </div>

            {/* Subtotal Summary Box */}
            <div className="bg-slate-50 rounded-xl p-3 mb-5 flex items-center justify-between border border-slate-100">
              <span className="text-xs text-slate-500 font-medium">Subtotal</span>
              <span className="text-base font-semibold text-slate-900 tabular-nums">
                Rp {(selectedProduct.price * quantity).toLocaleString("id-ID")}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleCloseModal}
                className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs rounded-xl transition-all cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleAddToCart}
                className="flex-1 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white font-medium text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Check className="h-4 w-4" />
                <span>Tambahkan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
