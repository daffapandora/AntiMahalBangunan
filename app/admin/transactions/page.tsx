"use client";

import { useState } from "react";
import {
  Search,
  Download,
  Filter,
  Calendar,
  Receipt,
  User,
  DollarSign,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { AdminLayout } from "@/components/admin/admin-layout";

// Dummy transaction data
const transactions = [
  {
    id: "TRX-001",
    invoiceNo: "INV-2025-001",
    date: "15 Des 2025, 16:45",
    customer: "Toko Maju Jaya",
    cashier: "Siti Nurhaliza",
    items: 5,
    subtotal: 1250000,
    discount: 0,
    total: 1250000,
    paymentMethod: "Cash",
    status: "Completed",
  },
  {
    id: "TRX-002",
    invoiceNo: "INV-2025-002",
    date: "15 Des 2025, 15:20",
    customer: "Walk-in Customer",
    cashier: "Budi Santoso",
    items: 2,
    subtotal: 450000,
    discount: 0,
    total: 450000,
    paymentMethod: "Transfer",
    status: "Completed",
  },
  {
    id: "TRX-003",
    invoiceNo: "INV-2025-003",
    date: "15 Des 2025, 14:30",
    customer: "PT Bangun Sentosa",
    cashier: "Siti Nurhaliza",
    items: 12,
    subtotal: 8700000,
    discount: 200000,
    total: 8500000,
    paymentMethod: "Transfer",
    status: "Completed",
  },
  {
    id: "TRX-004",
    invoiceNo: "INV-2025-004",
    date: "15 Des 2025, 13:15",
    customer: "Pak Ahmad",
    cashier: "Andi Wijaya",
    items: 3,
    subtotal: 750000,
    discount: 0,
    total: 750000,
    paymentMethod: "Cash",
    status: "Completed",
  },
  {
    id: "TRX-005",
    invoiceNo: "INV-2025-005",
    date: "15 Des 2025, 11:00",
    customer: "Ibu Ratna",
    cashier: "Budi Santoso",
    items: 8,
    subtotal: 2350000,
    discount: 50000,
    total: 2300000,
    paymentMethod: "Cash",
    status: "Completed",
  },
];

export default function TransactionsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleExport = () => {
    alert("Export functionality: Download transaksi sebagai CSV/Excel");
  };

  const handleViewDetails = (transaction: any) => {
    alert(`View Details untuk ${transaction.invoiceNo}\n\nFitur ini akan menampilkan:\n- Detail items\n- Subtotal & discount\n- Payment info\n- Print receipt option`);
  };

  // Calculate stats
  const stats = {
    totalTransactions: transactions.length,
    totalRevenue: transactions.reduce((sum, t) => sum + t.total, 0),
    cashTransactions: transactions.filter((t) => t.paymentMethod === "Cash")
      .length,
    transferTransactions: transactions.filter(
      (t) => t.paymentMethod === "Transfer"
    ).length,
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Transactions</h1>
            <p className="text-slate-600 mt-1">
              View and manage all sales transactions
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              className="gap-2 text-slate-900"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="h-4 w-4" />
              Filter
            </Button>
            <Button 
              variant="outline" 
              className="gap-2 text-slate-900"
              onClick={() => setShowDatePicker(!showDatePicker)}
            >
              <Calendar className="h-4 w-4" />
              Date Range
            </Button>
            <Button 
              className="gap-2 bg-orange-600 hover:bg-orange-700"
              onClick={handleExport}
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-l-4 border-l-blue-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Total Transactions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {formatNumber(stats.totalTransactions)}
              </div>
              <p className="text-xs text-slate-500 mt-1">Today</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Total Revenue
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {formatCurrency(stats.totalRevenue)}
              </div>
              <p className="text-xs text-slate-500 mt-1">Today</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-orange-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Cash Payments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {stats.cashTransactions}
              </div>
              <p className="text-xs text-slate-500 mt-1">Transactions</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-purple-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Transfer Payments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {stats.transferTransactions}
              </div>
              <p className="text-xs text-slate-500 mt-1">Transactions</p>
            </CardContent>
          </Card>
        </div>

        {/* Transactions Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Transaction History</CardTitle>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by invoice, customer..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent w-80 text-slate-900"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-y border-slate-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      Invoice No
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      Date & Time
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      Cashier
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      Items
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      Payment
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      Total
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {transactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Receipt className="h-4 w-4 text-slate-400" />
                          <span className="font-medium text-slate-900">
                            {transaction.invoiceNo}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-slate-900">
                          {transaction.date}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-slate-400" />
                          <span className="text-sm text-slate-900">
                            {transaction.customer}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-slate-600">
                          {transaction.cashier}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="secondary">{transaction.items}</Badge>
                      </td>
                      <td className="px-6 py-4">
                        <Badge
                          variant={
                            transaction.paymentMethod === "Cash"
                              ? "success"
                              : "secondary"
                          }
                        >
                          {transaction.paymentMethod}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-slate-900">
                          {formatCurrency(transaction.total)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          onClick={() => handleViewDetails(transaction)}
                        >
                          View Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
