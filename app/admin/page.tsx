"use client";

import { useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  ShoppingCart,
  AlertTriangle,
  Users,
  DollarSign,
  Package,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatCurrency, formatNumber, formatDateTime } from "@/lib/utils";
import { AdminLayout } from "@/components/admin/admin-layout";

// Dummy data for charts
const revenueData = {
  daily: [
    { date: "Mon", revenue: 4500000, transactions: 45 },
    { date: "Tue", revenue: 5200000, transactions: 52 },
    { date: "Wed", revenue: 4800000, transactions: 48 },
    { date: "Thu", revenue: 6100000, transactions: 61 },
    { date: "Fri", revenue: 7200000, transactions: 72 },
    { date: "Sat", revenue: 8500000, transactions: 85 },
    { date: "Sun", revenue: 6300000, transactions: 63 },
  ],
  weekly: [
    { week: "Week 1", revenue: 28000000, transactions: 280 },
    { week: "Week 2", revenue: 32000000, transactions: 320 },
    { week: "Week 3", revenue: 35000000, transactions: 350 },
    { week: "Week 4", revenue: 38000000, transactions: 380 },
  ],
  monthly: [
    { month: "Jan", revenue: 120000000, transactions: 1200 },
    { month: "Feb", revenue: 135000000, transactions: 1350 },
    { month: "Mar", revenue: 142000000, transactions: 1420 },
    { month: "Apr", revenue: 158000000, transactions: 1580 },
    { month: "May", revenue: 165000000, transactions: 1650 },
    { month: "Jun", revenue: 172000000, transactions: 1720 },
  ],
};

// Dummy data for recent transactions
const recentTransactions = [
  {
    id: "TRX-001",
    customer: "Toko Maju Jaya",
    amount: 1250000,
    items: 5,
    cashier: "Siti",
    time: "10 menit lalu",
    paymentMethod: "Cash",
  },
  {
    id: "TRX-002",
    customer: "Walk-in Customer",
    amount: 450000,
    items: 2,
    cashier: "Budi",
    time: "25 menit lalu",
    paymentMethod: "Transfer",
  },
  {
    id: "TRX-003",
    customer: "PT Bangun Sentosa",
    amount: 8500000,
    items: 12,
    cashier: "Siti",
    time: "45 menit lalu",
    paymentMethod: "Transfer",
  },
  {
    id: "TRX-004",
    customer: "Pak Ahmad",
    amount: 750000,
    items: 3,
    cashier: "Andi",
    time: "1 jam lalu",
    paymentMethod: "Cash",
  },
];

// Dummy data for top products
const topProducts = [
  {
    name: "Semen Gresik 50kg",
    category: "Semen",
    sold: 285,
    revenue: 31350000,
    stock: 450,
    trend: "up",
  },
  {
    name: "Besi Beton 10mm",
    category: "Besi",
    sold: 120,
    revenue: 18000000,
    stock: 80,
    trend: "up",
  },
  {
    name: "Cat Tembok Avian 20L",
    category: "Cat",
    sold: 95,
    revenue: 23750000,
    stock: 25,
    trend: "down",
  },
  {
    name: "Pasir Cor (per m³)",
    category: "Material",
    sold: 45,
    revenue: 22500000,
    stock: 150,
    trend: "up",
  },
  {
    name: "Keramik Platinum 40x40",
    category: "Keramik",
    sold: 320,
    revenue: 19200000,
    stock: 180,
    trend: "up",
  },
];

// Dummy data for low stock items
const lowStockItems = [
  { name: "Cat Tembok Avian 20L", category: "Cat", stock: 25, minStock: 50 },
  { name: "Paku 2 inch (1 kg)", category: "Hardware", stock: 8, minStock: 20 },
  { name: "Kunci Pas 10mm", category: "Tools", stock: 5, minStock: 15 },
  { name: "Lem Kayu Rajawali", category: "Kimia", stock: 12, minStock: 30 },
];

export default function AdminDashboard() {
  const [revenueView, setRevenueView] = useState<"daily" | "weekly" | "monthly">(
    "daily"
  );

  // KPI data
  const kpiData = {
    todayRevenue: 7200000,
    revenueChange: 12.5,
    totalTransactions: 72,
    transactionChange: -3.2,
    lowStockCount: 4,
    activeCashiers: 3,
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-600 mt-1">
            Welcome back! Here&apos;s what&apos;s happening with your store today.
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* Today's Revenue */}
          <Card className="border-l-4 border-l-orange-600">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-slate-600">
                Today&apos;s Revenue
              </CardTitle>
              <DollarSign className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {formatCurrency(kpiData.todayRevenue)}
              </div>
              <div className="flex items-center gap-1 mt-1">
                {kpiData.revenueChange > 0 ? (
                  <TrendingUp className="h-4 w-4 text-green-600" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-red-600" />
                )}
                <span
                  className={`text-xs font-medium ${
                    kpiData.revenueChange > 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {kpiData.revenueChange > 0 ? "+" : ""}
                  {kpiData.revenueChange}%
                </span>
                <span className="text-xs text-slate-500">vs yesterday</span>
              </div>
            </CardContent>
          </Card>

          {/* Total Transactions */}
          <Card className="border-l-4 border-l-blue-600">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-slate-600">
                Transactions
              </CardTitle>
              <ShoppingCart className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {formatNumber(kpiData.totalTransactions)}
              </div>
              <div className="flex items-center gap-1 mt-1">
                {kpiData.transactionChange > 0 ? (
                  <TrendingUp className="h-4 w-4 text-green-600" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-red-600" />
                )}
                <span
                  className={`text-xs font-medium ${
                    kpiData.transactionChange > 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {kpiData.transactionChange > 0 ? "+" : ""}
                  {kpiData.transactionChange}%
                </span>
                <span className="text-xs text-slate-500">vs yesterday</span>
              </div>
            </CardContent>
          </Card>

          {/* Low Stock Alert */}
          <Card className="border-l-4 border-l-red-600">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-slate-600">
                Low Stock Alerts
              </CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {kpiData.lowStockCount}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Items need restock
              </p>
            </CardContent>
          </Card>

          {/* Active Cashiers */}
          <Card className="border-l-4 border-l-green-600">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-slate-600">
                Active Cashiers
              </CardTitle>
              <Users className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {kpiData.activeCashiers}
              </div>
              <p className="text-xs text-slate-500 mt-1">Currently on shift</p>
            </CardContent>
          </Card>
        </div>

        {/* Revenue Chart */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Revenue History</CardTitle>
              <Tabs
                value={revenueView}
                onValueChange={(value) =>
                  setRevenueView(value as "daily" | "weekly" | "monthly")
                }
              >
                <TabsList>
                  <TabsTrigger value="daily">Daily</TabsTrigger>
                  <TabsTrigger value="weekly">Weekly</TabsTrigger>
                  <TabsTrigger value="monthly">Monthly</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={revenueData[revenueView]}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200" />
                <XAxis
                  dataKey={
                    revenueView === "daily"
                      ? "date"
                      : revenueView === "weekly"
                      ? "week"
                      : "month"
                  }
                  className="text-xs"
                />
                <YAxis
                  className="text-xs"
                  tickFormatter={(value) =>
                    `${(value / 1000000).toFixed(0)}M`
                  }
                />
                <Tooltip
                  formatter={(value: number | undefined) => value ? formatCurrency(value) : ""}
                  contentStyle={{
                    backgroundColor: "white",
                    border: "1px solid #e2e8f0",
                    borderRadius: "0.5rem",
                  }}
                />
                <Legend />
                <Bar dataKey="revenue" fill="#ea580c" name="Revenue" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Recent Activity - Two Column Layout */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Recent Transactions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Recent Transactions</span>
                <Badge variant="secondary">
                  {recentTransactions.length} today
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentTransactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-sm text-slate-900">
                          {transaction.id}
                        </p>
                        <Badge
                          variant={
                            transaction.paymentMethod === "Cash"
                              ? "success"
                              : "secondary"
                          }
                          className="text-xs"
                        >
                          {transaction.paymentMethod}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600">
                        {transaction.customer} • {transaction.items} items
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        by {transaction.cashier} • {transaction.time}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900">
                        {formatCurrency(transaction.amount)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Top Selling Products */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Top Selling Products</span>
                <Badge variant="secondary">Last 7 Days</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {topProducts.map((product, index) => (
                  <div
                    key={product.name}
                    className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-orange-100 text-orange-600 font-bold text-sm">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-sm text-slate-900">
                          {product.name}
                        </p>
                        {product.trend === "up" ? (
                          <TrendingUp className="h-3 w-3 text-green-600" />
                        ) : (
                          <TrendingDown className="h-3 w-3 text-red-600" />
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        {product.category} • Sold: {formatNumber(product.sold)}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge
                          variant={
                            product.stock > 100 ? "success" : "warning"
                          }
                          className="text-xs"
                        >
                          Stock: {formatNumber(product.stock)}
                        </Badge>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-sm text-slate-900">
                        {formatCurrency(product.revenue)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Low Stock Alerts */}
        <Card className="border-l-4 border-l-red-600">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Low Stock Alerts - Immediate Action Required
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              {lowStockItems.map((item) => (
                <div
                  key={item.name}
                  className="p-4 bg-red-50 border border-red-200 rounded-lg"
                >
                  <div className="flex items-start justify-between mb-2">
                    <Package className="h-5 w-5 text-red-600" />
                    <Badge variant="destructive" className="text-xs">
                      Critical
                    </Badge>
                  </div>
                  <p className="font-medium text-sm text-slate-900 mb-1">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-600 mb-2">{item.category}</p>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-red-600 font-bold">
                      Stock: {item.stock}
                    </span>
                    <span className="text-slate-500">
                      Min: {item.minStock}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 bg-red-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-red-600"
                      style={{
                        width: `${(item.stock / item.minStock) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
