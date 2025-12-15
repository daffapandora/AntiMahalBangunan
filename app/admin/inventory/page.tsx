"use client";

import { useState, useMemo, useEffect } from "react";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  SortingState,
  ColumnFiltersState,
} from "@tanstack/react-table";
import {
  Package,
  Plus,
  Search,
  ArrowUpDown,
  Edit,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Image as ImageIcon,
  X,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatCurrency, formatNumber, cn } from "@/lib/utils";
import { AdminLayout } from "@/components/admin/admin-layout";

// Product type
type Product = {
  id: string;
  image: string | null;
  name: string;
  sku: string;
  category: string;
  categoryId: number | null;
  baseUnit: string;
  stock: number;
  minStock: number;
  buyPrice: number;
  sellPrice: number;
  units: { unit: string; factor: number }[];
  supplierName?: string;
  description?: string;
};

// Dummy product data
const dummyProducts: Product[] = [
  {
    id: "1",
    image: null,
    name: "Semen Gresik 50kg",
    sku: "SEM-GRS-50",
    category: "Semen",
    categoryId: 1,
    baseUnit: "Sak",
    stock: 450,
    minStock: 100,
    buyPrice: 65000,
    sellPrice: 75000,
    units: [
      { unit: "Sak", factor: 1 },
      { unit: "Truk", factor: 200 },
    ],
  },
  {
    id: "2",
    image: null,
    name: "Besi Beton 10mm",
    sku: "BES-BET-10",
    category: "Besi",
    categoryId: 1,
    baseUnit: "Batang",
    stock: 80,
    minStock: 50,
    buyPrice: 85000,
    sellPrice: 95000,
    units: [
      { unit: "Batang", factor: 1 },
      { unit: "Lonjor", factor: 6 },
    ],
  },
  {
    id: "3",
    image: null,
    name: "Cat Tembok Avian 20L",
    sku: "CAT-AVI-20",
    category: "Cat",
    categoryId: 3,
    baseUnit: "Pail",
    stock: 25,
    minStock: 50,
    buyPrice: 350000,
    sellPrice: 400000,
    units: [{ unit: "Pail", factor: 1 }],
  },
  {
    id: "4",
    image: null,
    name: "Paku 2 inch",
    sku: "PKU-2IN-1K",
    category: "Hardware",
    categoryId: 2,
    baseUnit: "Kg",
    stock: 8,
    minStock: 20,
    buyPrice: 18000,
    sellPrice: 22000,
    units: [
      { unit: "Kg", factor: 1 },
      { unit: "Ons", factor: 0.1 },
      { unit: "Karton", factor: 25 },
    ],
  },
  {
    id: "5",
    image: null,
    name: "Keramik Platinum 40x40",
    sku: "KER-PLT-40",
    category: "Keramik",
    categoryId: 1,
    baseUnit: "Dus",
    stock: 180,
    minStock: 50,
    buyPrice: 45000,
    sellPrice: 55000,
    units: [
      { unit: "Dus", factor: 1 },
      { unit: "Pcs", factor: 0.25 },
    ],
  },
  {
    id: "6",
    image: null,
    name: "Pasir Cor",
    sku: "PSR-COR-M3",
    category: "Material",
    categoryId: 5,
    baseUnit: "M³",
    stock: 150,
    minStock: 30,
    buyPrice: 350000,
    sellPrice: 425000,
    units: [
      { unit: "M³", factor: 1 },
      { unit: "Truk", factor: 8 },
    ],
  },
  {
    id: "7",
    image: null,
    name: "Triplek 3mm",
    sku: "TPK-3MM",
    category: "Kayu",
    categoryId: 4,
    baseUnit: "Lembar",
    stock: 65,
    minStock: 40,
    buyPrice: 75000,
    sellPrice: 90000,
    units: [{ unit: "Lembar", factor: 1 }],
  },
  {
    id: "8",
    image: null,
    name: "Kunci Pas Set",
    sku: "KNC-PAS-SET",
    category: "Tools",
    categoryId: 2,
    baseUnit: "Set",
    stock: 5,
    minStock: 15,
    buyPrice: 125000,
    sellPrice: 150000,
    units: [{ unit: "Set", factor: 1 }],
  },
];

export default function InventoryPage() {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "",
    categoryId: "",
    baseUnit: "",
    stock: 0,
    minStock: 5,
    supplierName: "",
    supplierCode: "",
    description: "",
    unitName: "",
    unitFactor: 1,
    unitPrice: 0,
  });

  // Fetch categories and products on mount
  useEffect(() => {
    fetchCategories();
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/products");
      if (res.ok) {
        const data = await res.json();
        // Transform database products to match Product type
        const transformedProducts = data.map((p: any) => ({
          id: p.id,
          image: null,
          name: p.name,
          sku: p.supplierCode || "",
          category: p.category?.name || "",
          categoryId: p.categoryId || null,
          baseUnit: p.baseUnit,
          stock: p.stock,
          minStock: p.minStock,
          buyPrice: p.units?.[0]?.buyPrice || 0,
          sellPrice: p.units?.[0]?.sellPrice || 0,
          units: p.units?.map((u: any) => ({
            unit: u.name,
            factor: u.conversionFactor,
          })) || [],
          supplierName: p.supplierName || "",
          description: p.description || "",
        }));
        setProducts(transformedProducts);
      } else {
        // Fallback to dummy data if API fails
        setProducts(dummyProducts);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
      setProducts(dummyProducts);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/categories");
      if (res.ok) {
        const data = await res.json();
        setCategories(data);
        console.log("Categories loaded:", data); // Debug
      } else {
        console.error("Failed to fetch categories");
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const handleAddProduct = async () => {
    if (!formData.name || !formData.categoryId || !formData.baseUnit) {
      alert("Mohon isi semua field yang diperlukan");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          categoryId: formData.categoryId,
          baseUnit: formData.baseUnit,
          stock: formData.stock,
          minStock: formData.minStock,
          supplierName: formData.supplierName || null,
          supplierCode: formData.supplierCode || null,
          description: formData.description || null,
          units: formData.unitName
            ? [
                {
                  unit: formData.unitName,
                  conversionFactor: formData.unitFactor,
                  sellPrice: formData.unitPrice,
                  buyPrice: 0,
                },
              ]
            : [],
        }),
      });

      if (res.ok) {
        const newProduct = await res.json();
        alert("Produk berhasil ditambahkan!");
        setIsAddModalOpen(false);
        // Reset form
        setFormData({
          name: "",
          categoryId: "",
          baseUnit: "",
          stock: 0,
          minStock: 5,
          supplierName: "",
          supplierCode: "",
          description: "",
          unitName: "",
          unitFactor: 1,
          unitPrice: 0,
        });
        // Refresh products
        fetchProducts();
      } else {
        const error = await res.json();
        alert(`Gagal menambahkan produk: ${error.error}`);
      }
    } catch (error) {
      console.error("Error adding product:", error);
      alert("Terjadi kesalahan saat menambahkan produk");
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditProduct = (product: Product) => {
    console.log("=== EDIT PRODUCT CLICKED ===");
    console.log("Product:", product);
    setSelectedProduct(product);
    setFormData({
      name: product.name,
      categoryId: product.categoryId ? product.categoryId.toString() : "",
      baseUnit: product.baseUnit,
      stock: product.stock,
      minStock: product.minStock,
      supplierName: product.supplierName || "",
      supplierCode: product.sku,
      description: product.description || "",
      unitName: "",
      unitFactor: 1,
      unitPrice: product.sellPrice,
    });
    setIsEditModalOpen(true);
  };

  const handleUpdateProduct = async () => {
    if (!selectedProduct) return;

    if (!formData.name || !formData.baseUnit) {
      alert("Nama produk dan unit dasar harus diisi");
      return;
    }

    setIsSaving(true);
    try {
      console.log("=== FRONTEND UPDATE REQUEST ===");
      console.log("Product ID:", selectedProduct.id);
      console.log("Form Data:", formData);
      
      const updatePayload: any = {
        name: formData.name,
        baseUnit: formData.baseUnit,
        stock: parseFloat(formData.stock.toString()),
        minStock: parseFloat(formData.minStock.toString()),
      };

      // Only add optional fields if they have values
      if (formData.categoryId && formData.categoryId !== "") {
        updatePayload.categoryId = formData.categoryId;
      }
      if (formData.supplierName) {
        updatePayload.supplierName = formData.supplierName;
      }
      if (formData.supplierCode) {
        updatePayload.supplierCode = formData.supplierCode;
      }
      if (formData.description) {
        updatePayload.description = formData.description;
      }

      console.log("Update payload:", updatePayload);
      
      const res = await fetch(`/api/products/${selectedProduct.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatePayload),
      });

      console.log("Response status:", res.status);
      console.log("Response headers:", Object.fromEntries(res.headers.entries()));
      
      // Try to get response text first
      const responseText = await res.text();
      console.log("Response text:", responseText);
      
      let responseData;
      try {
        responseData = responseText ? JSON.parse(responseText) : {};
      } catch (parseError) {
        console.error("Failed to parse response as JSON:", parseError);
        responseData = { error: "Invalid response format", details: responseText };
      }
      
      console.log("Parsed response data:", responseData);

      if (res.ok) {
        console.log("✅ Product updated successfully!");
        alert("Produk berhasil diupdate!");
        setIsEditModalOpen(false);
        setSelectedProduct(null);
        // Reset form
        setFormData({
          name: "",
          categoryId: "",
          baseUnit: "",
          stock: 0,
          minStock: 0,
          supplierName: "",
          supplierCode: "",
          description: "",
          unitName: "",
          unitFactor: 1,
          unitPrice: 0,
        });
        // Refresh products
        fetchProducts();
      } else {
        console.error("❌ Update failed:", responseData);
        const errorMsg = responseData.error || "Unknown error";
        const errorDetails = responseData.details || "";
        const errorType = responseData.type || "Unknown";
        alert(
          `Gagal mengupdate produk:\nError: ${errorMsg}\nDetails: ${errorDetails}\nType: ${errorType}`
        );
      }
    } catch (error) {
      console.error("❌ Exception during update:", error);
      alert("Terjadi kesalahan saat mengupdate produk: " + (error as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (confirm(`Hapus produk ${product.name}?`)) {
      try {
        const res = await fetch(`/api/products/${product.id}`, {
          method: "DELETE",
        });

        if (res.ok) {
          alert("Produk berhasil dihapus!");
          // Refresh products
          fetchProducts();
        } else {
          alert("Gagal menghapus produk");
        }
      } catch (error) {
        console.error("Error deleting product:", error);
        alert("Terjadi kesalahan saat menghapus produk");
      }
    }
  };

  // Table columns
  const columns = useMemo<ColumnDef<Product>[]>(
    () => [
      {
        accessorKey: "image",
        header: "Image",
        cell: ({ row }) => (
          <div className="flex items-center justify-center w-12 h-12 bg-slate-100 rounded-md">
            {row.original.image ? (
              <img
                src={row.original.image}
                alt={row.original.name}
                className="w-full h-full object-cover rounded-md"
              />
            ) : (
              <ImageIcon className="h-6 w-6 text-slate-400" />
            )}
          </div>
        ),
      },
      {
        accessorKey: "name",
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 hover:text-slate-900"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Product Name
            <ArrowUpDown className="h-4 w-4" />
          </button>
        ),
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-slate-900">{row.original.name}</p>
            <p className="text-xs text-slate-500">SKU: {row.original.sku}</p>
          </div>
        ),
      },
      {
        accessorKey: "category",
        header: "Category",
        cell: ({ row }) => (
          <Badge variant="secondary">{row.original.category}</Badge>
        ),
      },
      {
        accessorKey: "stock",
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 hover:text-slate-900"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Stock Level
            <ArrowUpDown className="h-4 w-4" />
          </button>
        ),
        cell: ({ row }) => {
          const stock = row.original.stock;
          const minStock = row.original.minStock;
          const isLowStock = stock < minStock;
          const stockPercentage = (stock / minStock) * 100;

          return (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                {isLowStock ? (
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                ) : (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                )}
                <span className="font-medium">
                  {formatNumber(stock)} {row.original.baseUnit}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Min: {minStock}</span>
                <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full transition-all",
                      isLowStock ? "bg-red-600" : "bg-green-600"
                    )}
                    style={{ width: `${Math.min(stockPercentage, 100)}%` }}
                  />
                </div>
              </div>
              {isLowStock && (
                <Badge variant="destructive" className="text-xs">
                  Low Stock
                </Badge>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "buyPrice",
        header: "Buy Price",
        cell: ({ row }) => (
          <span className="text-slate-700">
            {formatCurrency(row.original.buyPrice)}
          </span>
        ),
      },
      {
        accessorKey: "sellPrice",
        header: "Sell Price",
        cell: ({ row }) => (
          <span className="font-medium text-slate-900">
            {formatCurrency(row.original.sellPrice)}
          </span>
        ),
      },
      {
        id: "margin",
        header: "Margin",
        cell: ({ row }) => {
          const margin = row.original.sellPrice - row.original.buyPrice;
          const marginPercent = (
            (margin / row.original.buyPrice) *
            100
          ).toFixed(1);
          return (
            <div>
              <p className="font-medium text-green-600">
                {formatCurrency(margin)}
              </p>
              <p className="text-xs text-slate-500">{marginPercent}%</p>
            </div>
          );
        },
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
              onClick={() => handleEditProduct(row.original)}
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => handleDeleteProduct(row.original)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: products,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    state: {
      sorting,
      columnFilters,
      globalFilter,
    },
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  });

  // Calculate stats
  const stats = {
    totalProducts: products.length,
    lowStockCount: products.filter((p) => p.stock < p.minStock).length,
    totalValue: products.reduce((sum, p) => sum + p.stock * p.buyPrice, 0),
    categories: [...new Set(products.map((p) => p.category))].length,
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Inventory Management
            </h1>
            <p className="text-slate-600 mt-1">
              Manage your products, stock levels, and pricing
            </p>
          </div>
          <Dialog open={isAddModalOpen} onOpenChange={(open) => {
            setIsAddModalOpen(open);
            if (!open) {
              // Reset form when closing
              setFormData({
                name: "",
                categoryId: "",
                baseUnit: "",
                stock: 0,
                minStock: 5,
                supplierName: "",
                supplierCode: "",
                description: "",
                unitName: "",
                unitFactor: 1,
                unitPrice: 0,
              });
            }
          }}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-orange-600 hover:bg-orange-700">
                <Plus className="h-4 w-4" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-xl">Tambah Produk Baru</DialogTitle>
                <DialogDescription>
                  Isi detail produk di bawah ini
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-6 py-4">
                {/* Basic Info */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-700 border-b pb-2">
                    Informasi Dasar
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        Nama Produk <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Semen Gresik 50kg"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        SKU / Kode Supplier
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: SEM-GRS-50"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                        value={formData.supplierCode}
                        onChange={(e) =>
                          setFormData({ ...formData, supplierCode: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        Kategori <span className="text-red-500">*</span>
                      </label>
                      <select
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-slate-900 cursor-pointer"
                        value={formData.categoryId}
                        onChange={(e) => {
                          console.log("Category selected:", e.target.value);
                          setFormData({ ...formData, categoryId: e.target.value });
                        }}
                      >
                        <option value="" className="text-slate-500">
                          {categories.length === 0 ? "Loading categories..." : "Pilih Kategori"}
                        </option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id} className="text-slate-900">
                            {cat.name}
                          </option>
                        ))}
                      </select>
                      {categories.length === 0 && (
                        <p className="text-xs text-red-500 mt-1">
                          Tidak ada kategori. Pastikan database sudah di-seed.
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        Unit Dasar <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Sak, Kg, Pcs, Dus"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                        value={formData.baseUnit}
                        onChange={(e) =>
                          setFormData({ ...formData, baseUnit: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">
                      Deskripsi
                    </label>
                    <textarea
                      placeholder="Deskripsi produk (opsional)"
                      rows={2}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({ ...formData, description: e.target.value })
                      }
                    />
                  </div>
                </div>

                {/* Stock Info */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-700 border-b pb-2">
                    Informasi Stok
                  </h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        Stok Awal
                      </label>
                      <input
                        type="number"
                        placeholder="0"
                        min="0"
                        step="0.01"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                        value={formData.stock}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            stock: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        Min. Stok
                      </label>
                      <input
                        type="number"
                        placeholder="5"
                        min="0"
                        step="0.01"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                        value={formData.minStock}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            minStock: parseFloat(e.target.value) || 5,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        Nama Supplier
                      </label>
                      <input
                        type="text"
                        placeholder="Opsional"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                        value={formData.supplierName}
                        onChange={(e) =>
                          setFormData({ ...formData, supplierName: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Unit Penjualan */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-700 border-b pb-2">
                    Unit Penjualan (Opsional)
                  </h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        Nama Unit
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Karton, Dus"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                        value={formData.unitName}
                        onChange={(e) =>
                          setFormData({ ...formData, unitName: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        Faktor Konversi
                      </label>
                      <input
                        type="number"
                        placeholder="1"
                        min="0"
                        step="0.01"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                        value={formData.unitFactor}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            unitFactor: parseFloat(e.target.value) || 1,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        Harga Jual
                      </label>
                      <input
                        type="number"
                        placeholder="0"
                        min="0"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                        value={formData.unitPrice}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            unitPrice: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    Contoh: Jika unit dasar = "Pcs", nama unit = "Karton", faktor = 12, maka 1 Karton = 12 Pcs
                  </p>
                </div>
              </div>
              <DialogFooter className="gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={isSaving}
                >
                  Batal
                </Button>
                <Button
                  className="bg-orange-600 hover:bg-orange-700"
                  onClick={handleAddProduct}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Plus className="mr-2 h-4 w-4" />
                      Tambah Produk
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-l-4 border-l-blue-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Total Products
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {formatNumber(stats.totalProducts)}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {stats.categories} categories
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-red-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Low Stock Items
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {stats.lowStockCount}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Need immediate attention
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Total Inventory Value
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {formatCurrency(stats.totalValue)}
              </div>
              <p className="text-xs text-slate-500 mt-1">At buy price</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-orange-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Categories
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {stats.categories}
              </div>
              <p className="text-xs text-slate-500 mt-1">Product categories</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Products</CardTitle>
              <div className="flex items-center gap-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search products..."
                    value={globalFilter}
                    onChange={(e) => setGlobalFilter(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent w-64"
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-y border-slate-200">
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <th
                          key={header.id}
                          className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider"
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {isLoading ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
                          <p className="text-slate-600">Loading products...</p>
                        </div>
                      </td>
                    </tr>
                  ) : table.getRowModel().rows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-12 text-center">
                        <p className="text-slate-600">No products found</p>
                      </td>
                    </tr>
                  ) : (
                    table.getRowModel().rows.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50 transition-colors"
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className="px-6 py-4">
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200">
              <div className="text-sm text-slate-600">
                Showing{" "}
                {table.getState().pagination.pageIndex *
                  table.getState().pagination.pageSize +
                  1}{" "}
                to{" "}
                {Math.min(
                  (table.getState().pagination.pageIndex + 1) *
                    table.getState().pagination.pageSize,
                  table.getFilteredRowModel().rows.length
                )}{" "}
                of {table.getFilteredRowModel().rows.length} results
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                >
                  Previous
                </Button>
                <div className="flex items-center gap-1">
                  {Array.from(
                    { length: table.getPageCount() },
                    (_, i) => i + 1
                  ).map((page) => (
                    <Button
                      key={page}
                      variant={
                        table.getState().pagination.pageIndex === page - 1
                          ? "default"
                          : "ghost"
                      }
                      size="sm"
                      onClick={() => table.setPageIndex(page - 1)}
                      className={
                        table.getState().pagination.pageIndex === page - 1
                          ? "bg-orange-600 hover:bg-orange-700"
                          : ""
                      }
                    >
                      {page}
                    </Button>
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Edit Product Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl">Edit Produk</DialogTitle>
            <DialogDescription>
              Update informasi produk di bawah ini
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-700 border-b pb-2">
                Informasi Produk
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Nama Produk <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    SKU / Kode
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                    value={formData.supplierCode}
                    onChange={(e) =>
                      setFormData({ ...formData, supplierCode: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Unit Dasar <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                    value={formData.baseUnit}
                    onChange={(e) =>
                      setFormData({ ...formData, baseUnit: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Nama Supplier
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                    value={formData.supplierName}
                    onChange={(e) =>
                      setFormData({ ...formData, supplierName: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Deskripsi
                </label>
                <textarea
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-700 border-b pb-2">
                Stok
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Stok Saat Ini
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                    value={formData.stock}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        stock: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Min. Stok
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                    value={formData.minStock}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        minStock: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setIsEditModalOpen(false)}
              disabled={isSaving}
            >
              Batal
            </Button>
            <Button
              className="bg-orange-600 hover:bg-orange-700"
              onClick={handleUpdateProduct}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>Update Produk</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
