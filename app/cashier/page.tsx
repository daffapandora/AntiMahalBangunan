// app/cashier/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, Barcode, Wifi, WifiOff, ShoppingCart, Package2, LayoutDashboard, X } from "lucide-react";
import { ProductGrid } from "@/components/pos/product-grid";
import { CartSidebar } from "@/components/pos/cart-sidebar";
import { PaymentModal } from "@/components/pos/payment-modal";
import { OpenShiftModal } from "@/components/pos/open-shift-modal";
import { useCartStore } from "@/lib/pos-store";

// Type definitions
interface UserData {
  id: number;
  loginId: string;
  namaLogin: string;
  aksesLevel: "Manager" | "Admin" | "Kasir" | "Gudang";
}

interface POSProduct {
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

interface APIProductResponse {
  id: string;
  name: string;
  stock: number;
  image: string | null;
  baseUnit?: string;
  category?: { name: string };
  units?: Array<{
    id: string;
    name: string;
    conversionFactor: number;
    sellPrice: number;
  }>;
}

export default function CashierPage() {
  const router = useRouter();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [isBarcodeMode, setIsBarcodeMode] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isShiftOpen, setIsShiftOpen] = useState(false);
  const [hasActiveShift, setHasActiveShift] = useState(true);
  const [products, setProducts] = useState<POSProduct[]>([]);
  const [categories, setCategories] = useState<string[]>(["Semua"]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserData | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const { isOffline, setOffline, items } = useCartStore();

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) {
          window.location.href = "/login";
          return;
        }

        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          console.error("Expected JSON but got:", contentType);
          window.location.href = "/login";
          return;
        }

        const data = await res.json();
        if (!data.success) {
          window.location.href = "/login";
          return;
        }
        setUser(data.user);
        setIsCheckingAuth(false);
      } catch (error) {
        console.error("Auth check failed:", error);
        window.location.href = "/login";
      }
    };
    checkAuth();
  }, [router]);

  // Fetch products function - extracted so it can be called after checkout
  const fetchProducts = async () => {
    try {
      const res = await fetch("/api/products");
      if (res.ok) {
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          console.error("Expected JSON but got:", contentType);
          setLoading(false);
          return;
        }

        const data = await res.json();
        const transformedProducts: POSProduct[] = (data.products || []).map((p: APIProductResponse) => {
          const firstUnit = p.units?.[0];
          return {
            id: p.id,
            name: p.name,
            sku: p.id,
            category: p.category?.name || "Uncategorized",
            unit: firstUnit?.name || p.baseUnit || "Pcs",
            unitId: firstUnit?.id || p.id,
            conversionFactor: firstUnit?.conversionFactor || 1,
            price: firstUnit?.sellPrice || 0,
            stock: p.stock || 0,
            image: p.image || null,
          };
        });
        setProducts(transformedProducts);

        const categorySet = new Set<string>(transformedProducts.map((p) => p.category).filter(Boolean));
        const uniqueCategories: string[] = ["Semua", ...categorySet];
        setCategories(uniqueCategories);
      } else {
        console.error("Failed to fetch products, status:", res.status);
      }
    } catch (error) {
      console.error("Failed to fetch products:", error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch products on mount
  useEffect(() => {
    if (!isCheckingAuth) {
      fetchProducts();
    }
  }, [isCheckingAuth]);

  // Check online status
  useEffect(() => {
    const handleOnline = () => setOffline(false);
    const handleOffline = () => setOffline(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [setOffline]);

  // Filter products
  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.sku?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "Semua" || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleOpenShift = (_initialCash: number) => {
    // TODO: Implement shift tracking in production
    setHasActiveShift(true);
    setIsShiftOpen(false);
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.href = "/login";
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  // Show loading while checking auth
  if (isCheckingAuth) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-700 mx-auto mb-4"></div>
          <p className="text-slate-600">Memeriksa autentikasi...</p>
        </div>
      </div>
    );
  }

  if (isShiftOpen && !hasActiveShift) {
    return <OpenShiftModal onOpenShift={handleOpenShift} />;
  }

  return (
    <div className="h-screen flex flex-col bg-slate-100 overflow-hidden">
      {/* Offline Banner */}
      {isOffline && (
        <div className="bg-amber-500 text-white px-3 sm:px-4 py-2 flex items-center justify-center gap-2 font-semibold text-sm">
          <WifiOff className="h-4 w-4 sm:h-5 sm:w-5" />
          <span className="text-xs sm:text-base">Mode Offline - Data Tersimpan Lokal</span>
        </div>
      )}

      {/* Top Bar - Clean Header */}
      <header className="bg-slate-800 text-white px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between shrink-0 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="bg-white/10 p-2 rounded-xl">
            <Package2 className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div>
            <h1 className="text-base sm:text-xl font-bold">
              <span className="hidden sm:inline">Kasir - </span>Anti Mahal Bangunan
            </h1>
            <p className="text-xs text-slate-400 hidden sm:block">Sistem Point of Sale</p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          {/* User info */}
          <div className="hidden md:flex items-center gap-3 px-4 py-2 bg-white/10 rounded-xl">
            {isOffline ? (
              <WifiOff className="h-4 w-4 text-amber-400" />
            ) : (
              <Wifi className="h-4 w-4 text-emerald-400" />
            )}
            <div className="text-sm">
              <p className="text-slate-400 text-xs">Kasir</p>
              <p className="font-semibold">{user?.namaLogin || user?.loginId}</p>
            </div>
          </div>
          {/* Go to Admin Button - Only for SUPER_ADMIN and ADMIN */}
          {user && (user.aksesLevel === "Manager" || user.aksesLevel === "Admin") && (
            <Link
              href="/admin"
              className="hidden sm:flex px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-xl transition-all items-center gap-2"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden md:inline">Ke Admin</span>
            </Link>
          )}
          <button
            onClick={handleLogout}
            className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-white/10 rounded-xl transition-all border border-white/20"
          >
            Keluar
          </button>
          {/* Mobile cart toggle - shows item count */}
          <button
            onClick={() => setIsCartOpen(!isCartOpen)}
            className="lg:hidden px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold text-xs flex items-center gap-2 shadow-lg"
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="bg-white text-emerald-700 px-1.5 py-0.5 rounded-full text-xs font-bold">
              {items.length}
            </span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Panel - Product Catalog */}
        <div className="flex-1 flex flex-col bg-slate-100 overflow-hidden">
          {/* Search & Filter Bar */}
          <div className="bg-white border-b border-slate-200 p-4 sm:p-5 space-y-4 shrink-0 shadow-sm">
            {/* Instructions for new users */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-800 flex items-center gap-3">
              <span className="text-blue-500 text-lg">💡</span>
              <span>
                <strong>Tips:</strong> Ketik nama produk di kotak pencarian atau klik produk untuk menambahkan ke keranjang
              </span>
            </div>

            {/* Search */}
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari produk berdasarkan nama..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 border-2 border-slate-300 rounded-xl focus:border-slate-600 focus:ring-4 focus:ring-slate-200 text-slate-900 font-medium text-sm sm:text-base placeholder:text-slate-400 transition-all"
                  autoFocus
                />
              </div>
              <button
                onClick={() => setIsBarcodeMode(!isBarcodeMode)}
                className={`px-4 sm:px-6 py-3.5 rounded-xl font-semibold flex items-center gap-2 transition-all text-sm sm:text-base ${isBarcodeMode
                  ? "bg-slate-800 text-white shadow-lg"
                  : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                  }`}
              >
                <Barcode className="h-5 w-5" />
                <span className="hidden sm:inline">Scan</span>
              </button>
            </div>

            {/* Category Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide -mx-1 px-1">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 sm:px-5 py-2.5 rounded-xl font-semibold whitespace-nowrap transition-all text-xs sm:text-sm ${selectedCategory === category
                    ? "bg-slate-800 text-white shadow-lg"
                    : "bg-white text-slate-700 hover:bg-slate-50 border border-slate-200"
                    }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-700 mx-auto mb-4"></div>
                <p className="text-slate-600">Memuat produk...</p>
              </div>
            </div>
          ) : (
            <ProductGrid products={filteredProducts} />
          )}
        </div>

        {/* Right Panel - Cart & Checkout (Desktop) */}
        <div className="hidden lg:block">
          <CartSidebar onCheckout={() => setIsPaymentOpen(true)} />
        </div>

        {/* Mobile Cart Overlay */}
        {isCartOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-black/50" onClick={() => setIsCartOpen(false)}>
            <div
              className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-4 border-b bg-slate-800 text-white">
                <h2 className="text-lg font-bold">Keranjang Belanja</h2>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <CartSidebar
                onCheckout={() => {
                  setIsCartOpen(false);
                  setIsPaymentOpen(true);
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {isPaymentOpen && (
        <PaymentModal
          isOpen={isPaymentOpen}
          onClose={() => setIsPaymentOpen(false)}
          onPaymentSuccess={() => {
            // Refresh products to get updated stock after successful payment
            fetchProducts();
          }}
        />
      )}
    </div>
  );
}