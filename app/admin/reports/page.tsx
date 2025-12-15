"use client";

import { useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  Download,
  Calendar,
  DollarSign,
  Package,
  Users,
  PieChart,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart as RePieChart,
  Pie,
  Cell,
} from "recharts";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { AdminLayout } from "@/components/admin/admin-layout";

// Dummy data for sales report
const salesData = [
  { month: "Jan", sales: 120000000, profit: 24000000 },
  { month: "Feb", sales: 135000000, profit: 27000000 },
  { month: "Mar", sales: 142000000, profit: 28400000 },
  { month: "Apr", sales: 158000000, profit: 31600000 },
  { month: "May", sales: 165000000, profit: 33000000 },
  { month: "Jun", sales: 172000000, profit: 34400000 },
];

// Dummy data for category sales
const categorySales = [
  { name: "Semen", value: 35000000, percentage: 30 },
  { name: "Besi", value: 28000000, percentage: 24 },
  { name: "Cat", value: 23000000, percentage: 20 },
  { name: "Material", value: 18000000, percentage: 15 },
  { name: "Keramik", value: 13000000, percentage: 11 },
];

const COLORS = ["#ea580c", "#0ea5e9", "#8b5cf6", "#10b981", "#f59e0b"];

export default function ReportsPage() {
  const [reportType, setReportType] = useState<"sales" | "profit" | "inventory">(
    "sales"
  );

  const handleExportReport = () => {
    alert("Export Report: Download laporan sebagai PDF/Excel");
  };

  const handleSelectPeriod = () => {
    alert("Select Period: Pilih periode (Hari ini, Minggu ini, Bulan ini, Custom)");
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Reports & Analytics
            </h1>
            <p className="text-slate-600 mt-1">
              Comprehensive business insights and analytics
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              className="gap-2 text-slate-900"
              onClick={handleSelectPeriod}
            >
              <Calendar className="h-4 w-4" />
              Select Period
            </Button>
            <Button 
              className="gap-2 bg-orange-600 hover:bg-orange-700"
              onClick={handleExportReport}
            >
              <Download className="h-4 w-4" />
              Export Report
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-l-4 border-l-green-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Total Sales (6M)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {formatCurrency(892000000)}
              </div>
              <div className="flex items-center gap-1 mt-1">
                <TrendingUp className="h-4 w-4 text-green-600" />
                <span className="text-xs font-medium text-green-600">
                  +15.3%
                </span>
                <span className="text-xs text-slate-500">vs last period</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-blue-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Total Profit (6M)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {formatCurrency(178400000)}
              </div>
              <div className="flex items-center gap-1 mt-1">
                <TrendingUp className="h-4 w-4 text-green-600" />
                <span className="text-xs font-medium text-green-600">
                  +12.8%
                </span>
                <span className="text-xs text-slate-500">vs last period</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-orange-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Avg. Profit Margin
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">20.0%</div>
              <p className="text-xs text-slate-500 mt-1">Across all products</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-purple-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Best Category
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">Semen</div>
              <p className="text-xs text-slate-500 mt-1">
                {formatCurrency(35000000)} sales
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Report Tabs */}
        <Tabs defaultValue="sales" className="space-y-6">
          <TabsList>
            <TabsTrigger value="sales">Sales Report</TabsTrigger>
            <TabsTrigger value="profit">Profit Analysis</TabsTrigger>
            <TabsTrigger value="category">Category Performance</TabsTrigger>
          </TabsList>

          {/* Sales Report */}
          <TabsContent value="sales">
            <Card>
              <CardHeader>
                <CardTitle>Sales Trend (6 Months)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={salesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis
                      tickFormatter={(value) =>
                        `${(value / 1000000).toFixed(0)}M`
                      }
                    />
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value)}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="sales"
                      stroke="#ea580c"
                      strokeWidth={3}
                      name="Sales"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Profit Analysis */}
          <TabsContent value="profit">
            <Card>
              <CardHeader>
                <CardTitle>Sales vs Profit Comparison</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={salesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis
                      tickFormatter={(value) =>
                        `${(value / 1000000).toFixed(0)}M`
                      }
                    />
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value)}
                    />
                    <Legend />
                    <Bar dataKey="sales" fill="#0ea5e9" name="Sales" />
                    <Bar dataKey="profit" fill="#10b981" name="Profit" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Category Performance */}
          <TabsContent value="category">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Sales by Category</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <RePieChart>
                      <Pie
                        data={categorySales}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percentage }) =>
                          `${name}: ${percentage}%`
                        }
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {categorySales.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                    </RePieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Category Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {categorySales.map((category, index) => (
                      <div key={category.name} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: COLORS[index] }}
                            />
                            <span className="font-medium text-slate-900">
                              {category.name}
                            </span>
                          </div>
                          <span className="font-bold text-slate-900">
                            {formatCurrency(category.value)}
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2">
                          <div
                            className="h-2 rounded-full"
                            style={{
                              width: `${category.percentage}%`,
                              backgroundColor: COLORS[index],
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
