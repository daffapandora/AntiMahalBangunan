// components/pos/product-grid.tsx
"use client";

import { Package2, ShoppingCart, Plus, Minus, X, Check } from "lucide-react";
import { useCartStore } from "@/lib/pos-store";
import { useState } from "react";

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
  image: string | null;
}

interface ProductGridProps {
  products: Product[];
}

export function ProductGrid({ products }: ProductGridProps) {
  const { addItemWithQuantity } = useCartStore();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);

  const handleProductClick = (product: Product) => {
    setSelectedProduct(product);
    setQuantity(1);
  };

  // Optimized: single state update instead of N updates
  const handleAddToCart = () => {
    if (selectedProduct) {
      addItemWithQuantity({
        id: selectedProduct.id,
        name: selectedProduct.name,
        sku: selectedProduct.sku,
        price: selectedProduct.price,
        unit: selectedProduct.unit,
        unitId: selectedProduct.unitId,
        conversionFactor: selectedProduct.conversionFactor,
        stock: selectedProduct.stock,
        image: selectedProduct.image,
      }, quantity);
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
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center">
          <Package2 className="h-16 w-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500 text-lg font-medium">Tidak ada produk</p>
          <p className="text-slate-400 text-sm mt-1">Coba kata kunci pencarian yang berbeda</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
          {products.map((product) => (
            <button
              key={product.id}
              onClick={() => handleProductClick(product)}
              className="bg-white rounded-xl border border-slate-200 p-4 hover:border-slate-400 hover:shadow-lg transition-all group text-left"
            >
              {/* Product Image or Placeholder */}
              <div className="aspect-square bg-slate-100 rounded-xl mb-3 flex items-center justify-center group-hover:bg-slate-200 transition-colors overflow-hidden">
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover rounded-xl"
                  />
                ) : (
                  <Package2 className="h-12 w-12 text-slate-300 group-hover:text-slate-400 transition-colors" />
                )}
              </div>

              {/* Product Info */}
              <div className="space-y-2">
                <p className="font-bold text-slate-900 text-sm line-clamp-2 leading-tight">
                  {product.name}
                </p>
                <p className="text-xs text-slate-400 font-medium truncate">{product.sku}</p>

                {/* Price */}
                <p className="text-slate-800 font-bold text-base sm:text-lg">
                  Rp {(product.price || 0).toLocaleString("id-ID")}
                </p>

                {/* Stock Badge */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${(product.stock || 0) > 50
                    ? "bg-emerald-100 text-emerald-700"
                    : product.stock > 0
                      ? "bg-amber-100 text-amber-700"
                      : "bg-red-100 text-red-700"
                    }`}>
                    Stok: {product.stock}
                  </span>
                  <div className="bg-slate-100 p-2 rounded-full group-hover:bg-slate-700 group-hover:text-white transition-colors">
                    <Plus className="h-3.5 w-3.5 text-slate-500 group-hover:text-white transition-colors" />
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Add to Cart Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={handleCloseModal}>
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 sm:p-8 transform transition-all relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={handleCloseModal}
              className="absolute top-4 right-4 p-2 hover:bg-slate-100 rounded-full transition-colors"
            >
              <X className="h-5 w-5 text-slate-500" />
            </button>

            {/* Product Image */}
            <div className="aspect-square bg-slate-100 rounded-2xl mb-6 flex items-center justify-center overflow-hidden">
              {selectedProduct.image ? (
                <img
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                  className="w-full h-full object-cover rounded-2xl"
                />
              ) : (
                <Package2 className="h-24 w-24 text-slate-300" />
              )}
            </div>

            {/* Product Info */}
            <div className="space-y-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">{selectedProduct.name}</h3>
                <p className="text-sm text-slate-500 font-medium">SKU: {selectedProduct.sku}</p>
              </div>

              <div className="flex items-center justify-between py-4 border-y border-slate-200">
                <span className="text-slate-600 font-medium">Harga Satuan</span>
                <span className="text-2xl font-bold text-slate-800">
                  Rp {selectedProduct.price.toLocaleString("id-ID")}
                </span>
              </div>

              {/* Quantity Selector */}
              <div className="space-y-3">
                <label className="text-sm font-semibold text-slate-700">Jumlah yang akan ditambahkan:</label>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-12 h-12 flex items-center justify-center bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-slate-700 transition-colors"
                    disabled={quantity <= 1}
                  >
                    <Minus className="h-5 w-5" />
                  </button>
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Math.min(selectedProduct.stock, parseInt(e.target.value) || 1)))}
                    className="flex-1 text-center text-2xl font-bold text-slate-900 border-2 border-slate-200 rounded-xl py-3 focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                    min="1"
                    max={selectedProduct.stock}
                  />
                  <button
                    onClick={() => setQuantity(Math.min(selectedProduct.stock, quantity + 1))}
                    className="w-12 h-12 flex items-center justify-center bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-slate-700 transition-colors"
                    disabled={quantity >= selectedProduct.stock}
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
                <p className="text-sm text-slate-500 text-center">
                  Stok tersedia: <span className="font-semibold text-slate-700">{selectedProduct.stock}</span>
                </p>
              </div>

              {/* Total Price */}
              <div className="bg-slate-100 rounded-xl p-4 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-slate-700 font-semibold">Total Harga</span>
                  <span className="text-2xl font-bold text-slate-800">
                    Rp {(selectedProduct.price * quantity).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleCloseModal}
                  className="flex-1 px-6 py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={handleAddToCart}
                  className="flex-1 px-6 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <Check className="h-5 w-5" />
                  Tambah ke Keranjang
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
