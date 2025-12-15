// app/cashier/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, Grid3x3, Barcode, Wifi, WifiOff } from "lucide-react";
import { ProductGrid } from "@/components/pos/product-grid";
import { CartSidebar } from "@/components/pos/cart-sidebar";
import { PaymentModal } from "@/components/pos/payment-modal";
import { OpenShiftModal } from "@/components/pos/open-shift-modal";
import { useCartStore } from "@/lib/pos-store";

// Dummy product data - Building Materials
const dummyProducts = [
  {
    id: "1",
    name: "Semen Gresik 50kg",
    sku: "SEM-GRS-50",
    category: "Semen",
    unit: "Sak",
    price: 75000,
    stock: 450,
    image: null,
  },
  {
    id: "2",
    name: "Semen Tiga Roda 50kg",
    sku: "SEM-TR-50",
    category: "Semen",
    unit: "Sak",
    price: 73000,
    stock: 320,
    image: null,
  },
  {
    id: "3",
    name: "Cat Avitex 20L Putih",
    sku: "CAT-AVX-20",
    category: "Cat",
    unit: "Pail",
    price: 385000,
    stock: 45,
    image: null,
  },
  {
    id: "4",
    name: "Cat Dulux 5L Putih",
    sku: "CAT-DLX-5",
    category: "Cat",
    unit: "Kaleng",
    price: 195000,
    stock: 68,
    image: null,
  },
  {
    id: "5",
    name: "Paku 2 inch (1kg)",
    sku: "PKU-2IN-1K",
    category: "Paku",
    unit: "Kg",
    price: 22000,
    stock: 150,
    image: null,
  },
  {
    id: "6",
    name: "Besi Beton 10mm (12m)",
    sku: "BES-10MM",
    category: "Besi",
    unit: "Batang",
    price: 95000,
    stock: 220,
    image: null,
  },
  {
    id: "7",
    name: "Triplek 3mm (122x244)",
    sku: "TPK-3MM",
    category: "Kayu",
    unit: "Lembar",
    price: 89000,
    stock: 75,
    image: null,
  },
  {
    id: "8",
    name: "Pasir Cor (1m³)",
    sku: "PSR-COR-M3",
    category: "Material",
    unit: "M³",
    price: 425000,
    stock: 50,
    image: null,
  },
];

const categories = ["Semua", "Semen", "Cat", "Paku", "Besi", "Kayu", "Material"];

export default function CashierPage() {
  const router = useRouter();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [isBarcodeMode, setIsBarcodeMode] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isShiftOpen, setIsShiftOpen] = useState(true); // Show shift modal on first load
  const [hasActiveShift, setHasActiveShift] = useState(false);
  
  const { isOffline, setOffline } = useCartStore();

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) {
          // Not authenticated - redirect to login
          window.location.href = "/login";
          return;
        }
        const data = await res.json();
        if (!data.success) {
          window.location.href = "/login";
          return;
        }
        // Authenticated - allow access
        setIsCheckingAuth(false);
      } catch (error) {
        console.error("Auth check failed:", error);
        window.location.href = "/login";
      }
    };
    checkAuth();
  }, [router]);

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
  const filteredProducts = dummyProducts.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "Semua" || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleOpenShift = (initialCash: number) => {
    console.log("Shift opened with:", initialCash);
    setHasActiveShift(true);
    setIsShiftOpen(false);
    // TODO: Call API to create shift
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
    <div className="h-screen flex flex-col bg-slate-50">
      {/* Offline Banner */}
      {isOffline && (
        <div className="bg-yellow-500 text-white px-4 py-2 flex items-center justify-center gap-2 font-semibold">
          <WifiOff className="h-5 w-5" />
          <span>Mode Offline - Data Tersimpan Lokal</span>
        </div>
      )}

      {/* Top Bar */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Grid3x3 className="h-6 w-6 text-orange-600" />
          <h1 className="text-xl font-bold text-slate-800">Kasir - Anti Mahal Bangunan</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm">
            {isOffline ? (
              <WifiOff className="h-4 w-4 text-yellow-600" />
            ) : (
              <Wifi className="h-4 w-4 text-green-600" />
            )}
            <span className="text-slate-600">Kasir: <strong>cashier1</strong></span>
          </div>
          <button
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              window.location.href = "/login";
            }}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Main Content - Split Screen */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Product Catalog (65%) */}
        <div className="flex-1 flex flex-col bg-slate-50 overflow-hidden">
          {/* Search & Filter Bar */}
          <div className="bg-white border-b border-slate-200 p-4 space-y-3">
            {/* Search */}
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari produk atau SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border-2 border-slate-300 rounded-lg focus:border-orange-500 focus:ring-2 focus:ring-orange-200 text-slate-900 font-medium"
                  autoFocus
                />
              </div>
              <button
                onClick={() => setIsBarcodeMode(!isBarcodeMode)}
                className={`px-6 py-3 rounded-lg font-semibold flex items-center gap-2 transition-colors ${
                  isBarcodeMode
                    ? "bg-orange-600 text-white"
                    : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                }`}
              >
                <Barcode className="h-5 w-5" />
                Scan
              </button>
            </div>

            {/* Category Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-2">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 rounded-lg font-semibold whitespace-nowrap transition-colors ${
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
          <ProductGrid products={filteredProducts} />
        </div>

        {/* Right Panel - Cart & Checkout (35%) */}
        <CartSidebar onCheckout={() => setIsPaymentOpen(true)} />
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
