// components/pos/product-grid.tsx
"use client";

import { Package2, ShoppingCart } from "lucide-react";
import { useCartStore } from "@/lib/pos-store";

interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  price: number;
  stock: number;
  image: string | null;
}

interface ProductGridProps {
  products: Product[];
}

export function ProductGrid({ products }: ProductGridProps) {
  const { addItem } = useCartStore();

  const handleAddToCart = (product: Product) => {
    addItem({
      id: product.id,
      name: product.name,
      sku: product.sku,
      price: product.price,
      unit: product.unit,
      stock: product.stock,
    });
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
    <div className="flex-1 overflow-y-auto p-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {products.map((product) => (
          <button
            key={product.id}
            onClick={() => handleAddToCart(product)}
            className="bg-white rounded-lg border-2 border-slate-200 p-3 hover:border-orange-500 hover:shadow-lg transition-all group text-left"
          >
            {/* Product Image or Placeholder */}
            <div className="aspect-square bg-slate-100 rounded-lg mb-3 flex items-center justify-center">
              {product.image ? (
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover rounded-lg"
                />
              ) : (
                <Package2 className="h-12 w-12 text-slate-300" />
              )}
            </div>

            {/* Product Info */}
            <div className="space-y-1">
              <p className="font-semibold text-slate-900 text-sm line-clamp-2 group-hover:text-orange-600">
                {product.name}
              </p>
              <p className="text-xs text-slate-500">{product.sku}</p>
              
              {/* Price */}
              <p className="text-orange-600 font-bold text-lg mt-2">
                Rp {product.price.toLocaleString()}
              </p>
              
              {/* Stock Badge */}
              <div className="flex items-center justify-between mt-2">
                <span className={`text-xs px-2 py-1 rounded ${
                  product.stock > 50 
                    ? "bg-green-100 text-green-700" 
                    : product.stock > 0 
                    ? "bg-yellow-100 text-yellow-700" 
                    : "bg-red-100 text-red-700"
                }`}>
                  Stok: {product.stock}
                </span>
                <ShoppingCart className="h-4 w-4 text-slate-400 group-hover:text-orange-600" />
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
