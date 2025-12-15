// lib/types.ts
// Type definitions for BuildingStorePOS

export enum Role {
  ADMIN = "ADMIN",
  CASHIER = "CASHIER",
}

// ============================================
// USER & AUTHENTICATION TYPES
// ============================================

export interface SessionUser {
  id: string;
  name: string;
  username: string;
  role: Role;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  user?: SessionUser;
  error?: string;
}

// ============================================
// PRODUCT & INVENTORY TYPES
// ============================================

export interface ProductWithUnits {
  id: string;
  name: string;
  categoryId: number;
  category: {
    id: number;
    name: string;
  };
  description?: string;
  baseUnit: string;
  stock: number;
  minStock: number;
  units: ProductUnit[];
  isActive: boolean;
}

export interface ProductUnit {
  id: string;
  productId: string;
  name: string;
  conversionFactor: number;
  buyPrice: number;
  sellPrice: number;
  barcode?: string;
  isActive: boolean;
}

export interface StockAlert {
  productId: string;
  productName: string;
  currentStock: number;
  minStock: number;
  baseUnit: string;
}

// ============================================
// POS & CART TYPES
// ============================================

export interface CartItem {
  id: string; // Temporary cart ID (not saved to DB)
  productId: string;
  productName: string;
  unitId: string;
  unitName: string;
  conversionFactor: number;
  sellPrice: number;
  quantity: number;
  subtotal: number;
  availableStock: number; // In base units
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
}

export interface CheckoutPayload {
  items: {
    productId: string;
    unitId: string;
    unitName: string;
    quantity: number;
    priceAtTime: number;
    conversionFactor: number;
  }[];
  subtotal: number;
  discount: number;
  total: number;
  cash: number;
  change: number;
  cashierId?: string;
  notes?: string;
}

export interface CheckoutResponse {
  success: boolean;
  invoiceNo?: string;
  transactionId?: string;
  error?: string;
  insufficientStock?: {
    productName: string;
    requested: number;
    available: number;
  }[];
}

// ============================================
// DASHBOARD & REPORTS TYPES
// ============================================

export interface DashboardStats {
  todaySales: number;
  todayTransactions: number;
  todayProfit: number;
  lowStockCount: number;
  topProducts: TopProduct[];
  recentTransactions: RecentTransaction[];
}

export interface TopProduct {
  productName: string;
  totalSold: number;
  revenue: number;
}

export interface RecentTransaction {
  id: string;
  invoiceNo: string;
  total: number;
  cashierName: string;
  createdAt: Date;
  itemCount: number;
}

export interface SalesReport {
  period: string; // "daily", "weekly", "monthly"
  date: string;
  sales: number;
  transactions: number;
  profit: number;
}

// ============================================
// API RESPONSE TYPES
// ============================================

export type ApiResponse<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      error: string;
    };

// ============================================
// FORM & VALIDATION TYPES
// ============================================

export interface CreateProductPayload {
  name: string;
  categoryId: number;
  description?: string;
  baseUnit: string;
  stock: number;
  minStock: number;
  supplierName?: string;
  units: {
    name: string;
    conversionFactor: number;
    buyPrice: number;
    sellPrice: number;
    barcode?: string;
  }[];
}

export interface UpdateProductPayload extends Partial<CreateProductPayload> {
  id: string;
}

export interface CreateUserPayload {
  name: string;
  username: string;
  password: string;
  role: Role;
}

// ============================================
// UTILITY TYPES
// ============================================

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface SearchParams {
  query?: string;
  categoryId?: number;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
