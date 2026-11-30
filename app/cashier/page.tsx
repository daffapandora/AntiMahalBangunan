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
  stockToko?: number;
  stockGudang?: number;
  totalStock?: number;
  image: string | null;
}

interface APIProductResponse {
  id: string;
  name: string;
  stock: number;
  stockToko?: number;
  stockGudang?: number;
  totalStock?: number;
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
  const { isOffline, setOffline, items, holdCurrentCart } = useCartStore();

  // Global POS Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // F2: Focus Search Input
      if (e.key === "F2") {
        e.preventDefault();
        const searchInput = document.getElementById("pos-search-input") as HTMLInputElement | null;
        searchInput?.focus();
        searchInput?.select();
      }
      // F8: Bayar Sekarang (Trigger Checkout Modal)
      else if (e.key === "F8") {
        e.preventDefault();
        if (items.length > 0 && !isPaymentOpen) {
          setIsPaymentOpen(true);
        }
      }
      // F9: Tahan Nota (Hold Bill)
      else if (e.key === "F9") {
        e.preventDefault();
        if (items.length > 0) {
          holdCurrentCart();
        }
      }
      // Escape: Close Payment Modal or Clear Search
      else if (e.key === "Escape") {
        if (isPaymentOpen) {
          e.preventDefault();
          setIsPaymentOpen(false);
        } else if (searchQuery) {
          e.preventDefault();
          setSearchQuery("");
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [items.length, isPaymentOpen, searchQuery, holdCurrentCart]);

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
            stockToko: p.stockToko,
            stockGudang: p.stockGudang,
            totalStock: p.totalStock,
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

  const handleOpenShift = (initialCash: number) => {
    // TODO: Implement shift tracking in production
    if (Number.isFinite(initialCash)) {
      localStorage.setItem("pos_initial_cash", String(initialCash));
    }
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

      {/* Top Bar - Apple Clean Header */}
      <header className="sticky top-0 z-40 bg-slate-900 text-white px-4 sm:px-6 py-2.5 flex items-center justify-between shrink-0 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
            <Package2 className="h-4 w-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold text-white tracking-tight">
                POS Kasir
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-medium text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Online
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              AntiMahal Bangunan Retail
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Cashier user pill */}
          <div className="flex items-center gap-2 px-2.5 py-1 bg-slate-800/80 border border-slate-700/60 rounded-lg text-xs">
            <div className="w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center font-semibold text-[10px] text-white">
              {(user?.namaLogin || "K").charAt(0).toUpperCase()}
            </div>
            <div className="hidden sm:block text-left">
              <span className="font-medium text-slate-200">
                {user?.namaLogin || user?.loginId}
              </span>
            </div>
            {isOffline ? (
              <span title="Status: Offline">
                <WifiOff className="h-3 w-3 text-amber-400" />
              </span>
            ) : (
              <span title="Status: Online">
                <Wifi className="h-3 w-3 text-emerald-400" />
              </span>
            )}
          </div>

          {/* Go to Admin Button */}
          {user && (user.aksesLevel === "Manager" || user.aksesLevel === "Admin") && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors border border-slate-700/60"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Admin</span>
            </Link>
          )}

          <button
            onClick={handleLogout}
            className="px-2.5 py-1 text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors border border-slate-700/60 cursor-pointer"
          >
            Keluar
          </button>

          {/* Mobile cart toggle */}
          <button
            onClick={() => setIsCartOpen(!isCartOpen)}
            className="lg:hidden px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span className="bg-white/20 text-white px-1.5 rounded-full text-[10px]">
              {items.length}
            </span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Panel - Product Catalog */}
        <div className="flex-1 flex flex-col bg-slate-100/70 overflow-hidden">
          {/* Search & Filter Bar */}
          <div className="bg-white border-b border-slate-200/80 p-3 sm:p-4 space-y-3 shrink-0">
            {/* Keyboard Shortcuts Helper Bar (Apple System Toolbar) */}
            <div className="bg-slate-50 border border-slate-200/60 rounded-xl px-3 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-500">Pintasan Terminal:</span>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-slate-700 font-medium shadow-2xs">F2</kbd> Cari
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-slate-700 font-medium shadow-2xs">F8</kbd> Bayar
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-slate-700 font-medium shadow-2xs">F9</kbd> Tahan
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-slate-700 font-medium shadow-2xs">Esc</kbd> Batal
                </span>
              </div>
            </div>

            {/* Search Input with Clear Button */}
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="pos-search-input"
                  type="text"
                  placeholder="Ketik nama atau kode barang material... (Tekan F2)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-9 py-2 bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 text-slate-900 text-xs sm:text-sm placeholder:text-slate-400 transition-all"
                  autoFocus
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-200 transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsBarcodeMode(!isBarcodeMode)}
                className={`px-3 py-2 rounded-xl font-medium flex items-center gap-1.5 transition-colors text-xs cursor-pointer ${
                  isBarcodeMode
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <Barcode className="h-4 w-4" />
                <span className="hidden sm:inline">Barcode</span>
              </button>
            </div>

            {/* Category Segmented Control Pills */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide -mx-1 px-1">
              {categories.map((category) => {
                const count =
                  category === "Semua"
                    ? products.length
                    : products.filter((p) => p.category === category).length;
                const isSelected = selectedCategory === category;

                return (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors text-xs flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? "bg-slate-900 text-white shadow-xs"
                        : "bg-slate-100 hover:bg-slate-200/80 text-slate-600"
                    }`}
                  >
                    <span>{category}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-slate-200 text-slate-500"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Product Grid */}
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-orange-500 border-t-transparent mx-auto mb-3"></div>
                <p className="text-slate-500 text-xs font-medium">Memuat katalog material...</p>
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