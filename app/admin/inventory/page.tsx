"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { toast } from "sonner";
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
// Type for API product update payload
interface ProductUpdatePayload {
  name: string;
  baseUnit: string;
  stock: number;
  minStock: number;
  buyPrice?: number;
  sellPrice?: number;
  categoryId?: string;
  supplierName?: string;
  supplierCode?: string;
  description?: string;
  image?: string;
}

interface CategoryOption {
  id: number;
  name: string;
}

interface ApiProductUnit {
  name: string;
  conversionFactor: number;
  buyPrice: number;
  sellPrice: number;
}

interface ApiProduct {
  id: string;
  image: string | null;
  name: string;
  supplierCode?: string | null;
  category?: { name: string } | null;
  categoryId?: number | null;
  baseUnit: string;
  stock: number;
  minStock: number;
  supplierName?: string | null;
  description?: string | null;
  units?: ApiProductUnit[];
}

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

export default function InventoryPage() {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);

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
    buyPrice: 0,
    sellPrice: 0,
    image: "",
  });

  // Fetch user role
  const fetchUserRole = async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.user) {
          setUserRole(data.user.aksesLevel);
        }
      }
    } catch (error) {
      console.error("Error fetching user role:", error);
    }
  };

  // Handle image upload and convert to base64
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('File harus berupa gambar (JPG, PNG, dll)');
        return;
      }
      // Validate file size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        toast.error('Ukuran gambar maksimal 2MB');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setImagePreview(base64String);
        setFormData({ ...formData, image: base64String });
      };
      reader.readAsDataURL(file);
    }
  };

  // Remove image
  const handleRemoveImage = () => {
    setImagePreview(null);
    setFormData({ ...formData, image: "" });
  };

  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const res = await fetch("/api/products", { signal: controller.signal });
      if (res.ok) {
        // Check if response is JSON
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          console.error("Expected JSON but got:", contentType);
          setLoadError("Respon server tidak valid saat memuat produk.");
          setProducts([]);
          return;
        }

        const response = await res.json();
        const data = response.products || [];
        // Transform database products to match Product type
        const transformedProducts = (data as ApiProduct[]).map((p) => ({
          id: p.id,
          image: p.image || null,
          name: p.name,
          sku: p.supplierCode || "",
          category: p.category?.name || "",
          categoryId: p.categoryId || null,
          baseUnit: p.baseUnit,
          stock: p.stock,
          minStock: p.minStock,
          buyPrice: p.units?.[0]?.buyPrice || 0,
          sellPrice: p.units?.[0]?.sellPrice || 0,
          units: p.units?.map((u) => ({
            unit: u.name,
            factor: u.conversionFactor,
          })) || [],
          supplierName: p.supplierName || "",
          description: p.description || "",
        }));
        setProducts(transformedProducts);
      } else {
        // Show empty state instead of dummy data
        console.error("Failed to fetch products from API");
        setLoadError("Gagal memuat produk dari server.");
        setProducts([]);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
      if ((error as Error).name === "AbortError") {
        setLoadError("Permintaan memuat produk melewati batas waktu. Silakan coba lagi.");
      } else {
        setLoadError("Terjadi kesalahan saat memuat produk.");
      }
      setProducts([]);
    } finally {
      clearTimeout(timeoutId);
      setIsLoading(false);
    }
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/categories");
      if (res.ok) {
        // Check if response is JSON
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          console.error("Expected JSON but got:", contentType);
          return;
        }

        const response = await res.json();
        const data = response.categories || [];
        setCategories(data);
      } else {
        console.error("Failed to fetch categories");
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  // Fetch categories and products on mount
  useEffect(() => {
    fetchCategories();
    fetchProducts();
    fetchUserRole();
  }, [fetchProducts]);

  const handleAddProduct = async () => {
    if (!formData.name || !formData.categoryId || !formData.baseUnit) {
      toast.warning("Mohon isi semua field yang diperlukan");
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
          image: formData.image || null,
          buyPrice: formData.buyPrice || 0,
          sellPrice: formData.sellPrice || 0,
          units: formData.unitName
            ? [
              {
                name: formData.unitName, // Changed from 'unit' to 'name'
                conversionFactor: formData.unitFactor,
                sellPrice: formData.unitPrice,
                buyPrice: formData.unitPrice, // Use same as sellPrice for now
                barcode: null,
                isActive: true,
              },
            ]
            : [],
        }),
      });

      if (res.ok) {
        await res.json();
        toast.success("Produk berhasil ditambahkan!");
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
          buyPrice: 0,
          sellPrice: 0,
          image: "",
        });
        setImagePreview(null);
        // Refresh products
        fetchProducts();
      } else {
        const error = await res.json();
        toast.error(`Gagal menambahkan produk: ${error.error}`);
      }
    } catch (error) {
      console.error("Error adding product:", error);
      toast.error("Terjadi kesalahan saat menambahkan produk");
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditProduct = (product: Product) => {
    setSelectedProduct(product);
    setImagePreview(product.image);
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
      buyPrice: product.buyPrice,
      sellPrice: product.sellPrice,
      image: product.image || "",
    });
    setIsEditModalOpen(true);
  };

  const handleUpdateProduct = async () => {
    if (!selectedProduct) return;

    if (!formData.name || !formData.baseUnit) {
      toast.warning("Nama produk dan unit dasar harus diisi");
      return;
    }

    setIsSaving(true);
    try {
      const updatePayload: ProductUpdatePayload = {
        name: formData.name,
        baseUnit: formData.baseUnit,
        stock: parseFloat(formData.stock.toString()),
        minStock: parseFloat(formData.minStock.toString()),
        buyPrice: parseFloat(formData.buyPrice?.toString()) || 0,
        sellPrice: parseFloat(formData.sellPrice?.toString()) || 0,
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
      if (formData.image) {
        updatePayload.image = formData.image;
      }

      const res = await fetch(`/api/products/${selectedProduct.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatePayload),
      });

      // Parse response
      const responseText = await res.text();
      let responseData: { error?: string; details?: string; type?: string };
      try {
        responseData = responseText ? JSON.parse(responseText) : {};
      } catch {
        responseData = { error: "Invalid response format", details: responseText };
      }

      if (res.ok) {
        toast.success("Produk berhasil diupdate!");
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
          buyPrice: 0,
          sellPrice: 0,
          image: "",
        });
        setImagePreview(null);
        // Refresh products
        fetchProducts();
      } else {
        const errorMsg = responseData.error || "Unknown error";
        const errorDetails = responseData.details || "";
        toast.error(`Gagal mengupdate produk: ${errorMsg}${errorDetails ? ` - ${errorDetails}` : ""}`);
      }
    } catch (error) {
      toast.error("Terjadi kesalahan saat mengupdate produk: " + (error as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProduct = useCallback(async (product: Product) => {
    if (confirm(`Hapus produk ${product.name}?`)) {
      try {
        const res = await fetch(`/api/products/${product.id}`, {
          method: "DELETE",
        });

        if (res.ok) {
          toast.success("Produk berhasil dihapus!");
          // Refresh products
          fetchProducts();
        } else {
          toast.error("Gagal menghapus produk");
        }
      } catch (error) {
        console.error("Error deleting product:", error);
        toast.error("Terjadi kesalahan saat menghapus produk");
      }
    }
  }, [fetchProducts]);

  // Table columns
  const columns = useMemo<ColumnDef<Product>[]>(
    () => [
      {
        accessorKey: "image",
        header: "Gambar",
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
            Nama Produk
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
        header: "Kategori",
        cell: ({ row }) => (
          <Badge variant="secondary">{row.original.category}</Badge>
        ),
      },
      {
        accessorKey: "supplierName",
        header: "Pemasok",
        cell: ({ row }) => (
          <span className="text-sm text-slate-600">
            {row.original.supplierName || "-"}
          </span>
        ),
      },
      {
        accessorKey: "stock",
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 hover:text-slate-900"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Level Stok
            <ArrowUpDown className="h-4 w-4" />
          </button>
        ),
        cell: ({ row }) => {
          const stock = row.original.stock;
          const minStock = row.original.minStock;
          const isLowStock = stock < minStock;
          const stockPercentage = minStock > 0 ? (stock / minStock) * 100 : 100;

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
                  Stok Menipis
                </Badge>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "buyPrice",
        header: "Harga Beli",
        cell: ({ row }) => (
          <span className="text-slate-700">
            {formatCurrency(row.original.buyPrice)}
          </span>
        ),
      },
      {
        accessorKey: "sellPrice",
        header: "Harga Jual",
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
          const marginPercent = row.original.buyPrice > 0 
            ? ((margin / row.original.buyPrice) * 100).toFixed(1)
            : "0.0";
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
        header: "Aksi",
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
    [handleDeleteProduct]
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
              <h1 className="text-3xl font-bold text-slate-900">Manajemen Inventaris</h1>
            <p className="text-slate-600 mt-1">
              Kelola produk, level stok, dan harga jual beli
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
                buyPrice: 0,
                sellPrice: 0,
                image: "",
              });
              setImagePreview(null);
            }
          }}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-orange-600 hover:bg-orange-700">
                <Plus className="h-4 w-4" />
                Tambah Produk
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
                {/* Image Upload */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-700 border-b pb-2">
                    Gambar Produk
                  </h3>
                  <div className="flex items-start gap-4">
                    {/* Image Preview */}
                    <div className="shrink-0">
                      <div className="w-32 h-32 border-2 border-dashed border-slate-300 rounded-lg overflow-hidden bg-slate-50 flex items-center justify-center">
                        {imagePreview ? (
                          <img
                            src={imagePreview}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="h-12 w-12 text-slate-400" />
                        )}
                      </div>
                    </div>

                    {/* Upload Controls */}
                    <div className="flex-1 space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        Upload Gambar (Opsional)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                          id="image-upload"
                        />
                        <label
                          htmlFor="image-upload"
                          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer text-sm font-medium transition-colors"
                        >
                          Pilih Gambar
                        </label>
                        {imagePreview && (
                          <button
                            type="button"
                            onClick={handleRemoveImage}
                            className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-sm font-medium transition-colors"
                          >
                            <X className="h-4 w-4 inline mr-1" />
                            Hapus
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        Format: JPG, PNG, GIF. Maksimal 2MB. Gambar akan disimpan sebagai teks (base64).
                      </p>
                    </div>
                  </div>
                </div>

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
                          setFormData({ ...formData, categoryId: e.target.value });
                        }}
                      >
                        <option value="" className="text-slate-500">
                          {categories.length === 0 ? "Loading categories..." : "Pilih Kategori"}
                        </option>
                        {Array.isArray(categories) && categories.map((cat) => (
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

                {/* Harga Dasar */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-700 border-b pb-2">
                    Informasi Harga (Satuan Dasar)
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        Harga Beli
                      </label>
                      <input
                        type="number"
                        placeholder="0"
                        min="0"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                        value={formData.buyPrice}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            buyPrice: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">
                        Harga Jual (HET)
                      </label>
                      <input
                        type="number"
                        placeholder="0"
                        min="0"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                        value={formData.sellPrice}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            sellPrice: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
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
                    Contoh: Jika unit dasar = &quot;Pcs&quot;, nama unit = &quot;Karton&quot;, faktor = 12, maka 1 Karton = 12 Pcs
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
                Total Produk
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {formatNumber(stats.totalProducts)}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {stats.categories} kategori
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-red-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Produk Stok Menipis
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {stats.lowStockCount}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Perlu perhatian segera
              </p>
            </CardContent>
          </Card>

          {/* Total Inventory Value - only visible to Manager and Admin */}
          {(userRole === "Manager" || userRole === "Admin") && (
            <Card className="border-l-4 border-l-green-600">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">
                  Nilai Total Inventaris
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">
                  {formatCurrency(stats.totalValue)}
                </div>
                <p className="text-xs text-slate-500 mt-1">Berdasarkan harga beli</p>
              </CardContent>
            </Card>
          )}

          <Card className="border-l-4 border-l-orange-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Kategori
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {stats.categories}
              </div>
              <p className="text-xs text-slate-500 mt-1">Jumlah kategori produk</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Produk</CardTitle>
              <div className="flex items-center gap-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Cari produk..."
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
                          <p className="text-slate-600">Memuat produk...</p>
                        </div>
                      </td>
                    </tr>
                  ) : loadError ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <p className="text-red-600">{loadError}</p>
                          <Button variant="outline" size="sm" onClick={fetchProducts}>
                            Coba Lagi
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ) : table.getRowModel().rows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-12 text-center">
                        <p className="text-slate-600">Belum ada produk</p>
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
              {(() => {
                const pageIndex = table.getState().pagination.pageIndex;
                const pageSize = table.getState().pagination.pageSize;
                const total = table.getFilteredRowModel().rows.length;
                const start = total === 0 ? 0 : pageIndex * pageSize + 1;
                const end = total === 0 ? 0 : Math.min((pageIndex + 1) * pageSize, total);
                return (
                  <div className="text-sm text-slate-600">
                    Menampilkan {start} sampai {end} dari {total} hasil
                  </div>
                );
              })()}
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                >
                  Sebelumnya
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
                  Berikutnya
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
            {/* Image Upload */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-700 border-b pb-2">
                Gambar Produk
              </h3>
              <div className="flex items-start gap-4">
                {/* Image Preview */}
                <div className="shrink-0">
                  <div className="w-32 h-32 border-2 border-dashed border-slate-300 rounded-lg overflow-hidden bg-slate-50 flex items-center justify-center">
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="h-12 w-12 text-slate-400" />
                    )}
                  </div>
                </div>

                {/* Upload Controls */}
                <div className="flex-1 space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Upload Gambar (Opsional)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      id="image-upload-edit"
                    />
                    <label
                      htmlFor="image-upload-edit"
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer text-sm font-medium transition-colors"
                    >
                      Pilih Gambar
                    </label>
                    {imagePreview && (
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-sm font-medium transition-colors"
                      >
                        <X className="h-4 w-4 inline mr-1" />
                        Hapus
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    Format: JPG, PNG, GIF. Maksimal 2MB. Gambar akan disimpan sebagai teks (base64).
                  </p>
                </div>
              </div>
            </div>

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
                    Kategori <span className="text-red-500">*</span>
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-slate-900 cursor-pointer"
                    value={formData.categoryId}
                    onChange={(e) => {
                      setFormData({ ...formData, categoryId: e.target.value });
                    }}
                  >
                    <option value="" className="text-slate-500">
                      {categories.length === 0 ? "Loading categories..." : "Pilih Kategori"}
                    </option>
                    {Array.isArray(categories) && categories.map((cat) => (
                      <option key={cat.id} value={cat.id} className="text-slate-900">
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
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
              </div>
              <div className="grid grid-cols-2 gap-4">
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
                <div></div>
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
                Informasi Harga (Satuan Dasar)
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Harga Beli
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    min="0"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                    value={formData.buyPrice}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        buyPrice: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Harga Jual (HET)
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    min="0"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-slate-900"
                    value={formData.sellPrice}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        sellPrice: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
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
