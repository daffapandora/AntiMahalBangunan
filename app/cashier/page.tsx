// app/cashier/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, Grid3x3, Barcode, Wifi, WifiOff, Menu, X } from "lucide-react";
import { ProductGrid } from "@/components/pos/product-grid";
import { CartSidebar } from "@/components/pos/cart-sidebar";
import { PaymentModal } from "@/components/pos/payment-modal";
import { OpenShiftModal } from "@/components/pos/open-shift-modal";
import { useCartStore } from "@/lib/pos-store";

const categories = ["Semua", "Semen", "Cat", "Paku", "Besi", "Kayu", "Material"];

export default function CashierPage() {
  const router = useRouter();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [isBarcodeMode, setIsBarcodeMode] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isShiftOpen, setIsShiftOpen] = useState(false);
  const [hasActiveShift, setHasActiveShift] = useState(true); // Skip shift for now
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [isCartOpen, setIsCartOpen] = useState(false); // For mobile cart toggle
  
  const { isOffline, setOffline } = useCartStore();

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) {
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

  // Fetch products
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch("/api/products");
        if (res.ok) {
          const data = await res.json();
          setProducts(data.products || []);
        }
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        setLoading(false);
      }
    };
    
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
  const filteredProducts = products.filter((product: any) => {
    const matchesSearch =
      product.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.id?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "Semua" || product.category?.name === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleOpenShift = (initialCash: number) => {
    console.log("Shift opened with:", initialCash);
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
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Memeriksa autentikasi...</p>
        </div>
      </div>
    );
  }

  if (isShiftOpen && !hasActiveShift) {
    return <OpenShiftModal onOpenShift={handleOpenShift} />;
  }

  return (
    <div className="h-screen flex flex-col bg-slate-50 overflow-hidden">
      {/* Offline Banner */}
      {isOffline && (
        <div className="bg-yellow-500 text-white px-3 sm:px-4 py-2 flex items-center justify-center gap-2 font-semibold text-sm">
          <WifiOff className="h-4 w-4 sm:h-5 sm:w-5" />
          <span className="text-xs sm:text-base">Mode Offline - Data Tersimpan Lokal</span>
        </div>
      )}

      {/* Top Bar */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2 sm:py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 sm:gap-3">
          <Grid3x3 className="h-5 w-5 sm:h-6 sm:w-6 text-orange-600" />
          <h1 className="text-sm sm:text-xl font-bold text-slate-800 truncate">
            <span className="hidden sm:inline">Kasir - </span>Anti Mahal Bangunan
          </h1>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="hidden md:flex items-center gap-2 text-sm">
            {isOffline ? (
              <WifiOff className="h-4 w-4 text-yellow-600" />
            ) : (
              <Wifi className="h-4 w-4 text-green-600" />
            )}
            <span className="text-slate-600">
              Kasir: <strong>{user?.name || user?.username}</strong>
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Logout
          </button>
          {/* Mobile cart toggle */}
          <button
            onClick={() => setIsCartOpen(!isCartOpen)}
            className="lg:hidden px-3 py-1.5 bg-orange-600 text-white rounded-lg font-semibold text-xs flex items-center gap-1"
          >
            <Menu className="h-4 w-4" />
            Keranjang
          </button>
        </div>
      </div>

      {/* Main Content - Split Screen */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Panel - Product Catalog */}
        <div className="flex-1 flex flex-col bg-slate-50 overflow-hidden">
          {/* Search & Filter Bar */}
          <div className="bg-white border-b border-slate-200 p-3 sm:p-4 space-y-3 shrink-0">
            {/* Search */}
            <div className="flex gap-2 sm:gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari produk..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 sm:pl-10 pr-3 sm:pr-4 py-2 sm:py-3 border-2 border-slate-300 rounded-lg focus:border-orange-500 focus:ring-2 focus:ring-orange-200 text-slate-900 font-medium text-sm sm:text-base"
                  autoFocus
                />
              </div>
              <button
                onClick={() => setIsBarcodeMode(!isBarcodeMode)}
                className={`px-3 sm:px-6 py-2 sm:py-3 rounded-lg font-semibold flex items-center gap-1 sm:gap-2 transition-colors text-xs sm:text-base ${
                  isBarcodeMode
                    ? "bg-orange-600 text-white"
                    : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                }`}
              >
                <Barcode className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="hidden sm:inline">Scan</span>
              </button>
            </div>

            {/* Category Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg font-semibold whitespace-nowrap transition-colors text-xs sm:text-sm ${
                    selectedCategory === category
                      ? "bg-orange-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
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
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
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
              <div className="flex items-center justify-between p-4 border-b">
                <h2 className="text-lg font-bold text-slate-800">Keranjang Belanja</h2>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-lg"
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
        />
      )}
    </div>
  );
}