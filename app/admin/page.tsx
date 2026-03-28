"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  TrendingUp,
  TrendingDown,
  ShoppingCart,
  AlertTriangle,
  DollarSign,
  Package,
  Loader2,
  RefreshCw,
  CreditCard,
  ClipboardList,
  PlusCircle,
  FileText,
  BarChart3,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { AdminLayout } from "@/components/admin/admin-layout";
import Link from "next/link";

interface DashboardData {
  kpi: {
    totalPenjualanHariIni: number;
    jumlahTransaksiHariIni: number;
    totalPembelianHariIni: number;
    piutangJatuhTempo: { jumlah: number; nilai: number };
    hutangJatuhTempo: { jumlah: number; nilai: number };
    stokMinimumCount: number;
  };
  penjualan7Hari: { tanggal: string; total: number }[];
  lowStockItems: {
    kode: string;
    nama: string;
    kategori: string;
    stok: number;
    minStok: number;
  }[];
}

export default function AdminDashboard() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await fetch("/api/admin/dashboard");
      if (res.ok) {
        const result = await res.json();
        if (result.success) {
          setData(result);
        }
      }
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => fetchData(true), 60000);
    return () => clearInterval(interval);
  }, []);

  const kpi = data?.kpi || {
    totalPenjualanHariIni: 0,
    jumlahTransaksiHariIni: 0,
    totalPembelianHariIni: 0,
    piutangJatuhTempo: { jumlah: 0, nilai: 0 },
    hutangJatuhTempo: { jumlah: 0, nilai: 0 },
    stokMinimumCount: 0,
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-orange-600 mx-auto mb-4" />
            <p className="text-slate-600">Memuat dasbor...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-slate-500 text-sm mt-0.5">
              Ringkasan toko hari ini
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Segarkan
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {/* Penjualan Hari Ini */}
          <Card className="border-l-4 border-l-green-500">
            <CardHeader className="flex flex-row items-center justify-between pb-1 space-y-0">
              <CardTitle className="text-xs font-medium text-slate-500">
                Penjualan Hari Ini
              </CardTitle>
              <DollarSign className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold text-slate-900">
                {formatCurrency(kpi.totalPenjualanHariIni)}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {formatNumber(kpi.jumlahTransaksiHariIni)} transaksi
              </p>
            </CardContent>
          </Card>

          {/* Pembelian Hari Ini */}
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader className="flex flex-row items-center justify-between pb-1 space-y-0">
              <CardTitle className="text-xs font-medium text-slate-500">
                Pembelian Hari Ini
              </CardTitle>
              <ShoppingCart className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold text-slate-900">
                {formatCurrency(kpi.totalPembelianHariIni)}
              </div>
            </CardContent>
          </Card>

          {/* Piutang Jatuh Tempo */}
          <Card className="border-l-4 border-l-orange-500">
            <CardHeader className="flex flex-row items-center justify-between pb-1 space-y-0">
              <CardTitle className="text-xs font-medium text-slate-500">
                Piutang Jatuh Tempo
              </CardTitle>
              <CreditCard className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold text-slate-900">
                {formatCurrency(kpi.piutangJatuhTempo.nilai)}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {kpi.piutangJatuhTempo.jumlah} faktur
              </p>
            </CardContent>
          </Card>

          {/* Hutang Jatuh Tempo */}
          <Card className="border-l-4 border-l-red-500">
            <CardHeader className="flex flex-row items-center justify-between pb-1 space-y-0">
              <CardTitle className="text-xs font-medium text-slate-500">
                Hutang Jatuh Tempo
              </CardTitle>
              <ClipboardList className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold text-slate-900">
                {formatCurrency(kpi.hutangJatuhTempo.nilai)}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {kpi.hutangJatuhTempo.jumlah} faktur
              </p>
            </CardContent>
          </Card>

          {/* Stok Minimum */}
          <Card className="border-l-4 border-l-yellow-500">
            <CardHeader className="flex flex-row items-center justify-between pb-1 space-y-0">
              <CardTitle className="text-xs font-medium text-slate-500">
                Stok Minimum
              </CardTitle>
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold text-slate-900">
                {kpi.stokMinimumCount}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">perlu reorder</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/penjualan/faktur-jual">
            <Button size="sm" className="gap-2 bg-orange-600 hover:bg-orange-700">
              <PlusCircle className="h-4 w-4" />
              Buat Faktur Jual
            </Button>
          </Link>
          <Link href="/admin/master/barang">
            <Button size="sm" variant="outline" className="gap-2">
              <Package className="h-4 w-4" />
              Tambah Barang
            </Button>
          </Link>
          <Link href="/admin/laporan/rekap-stok">
            <Button size="sm" variant="outline" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              Rekap Stok
            </Button>
          </Link>
          <Link href="/admin/laporan/umur-piutang">
            <Button size="sm" variant="outline" className="gap-2">
              <FileText className="h-4 w-4" />
              Cek Piutang JT
            </Button>
          </Link>
        </div>

        {/* Chart & Alerts */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Penjualan 7 Hari Chart */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Penjualan 7 Hari Terakhir</CardTitle>
            </CardHeader>
            <CardContent>
              {data?.penjualan7Hari && data.penjualan7Hari.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={data.penjualan7Hari}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200" />
                    <XAxis dataKey="tanggal" className="text-xs" />
                    <YAxis
                      className="text-xs"
                      tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`}
                    />
                    <Tooltip
                      formatter={(value) => formatCurrency(value as number)}
                      contentStyle={{
                        backgroundColor: "white",
                        border: "1px solid #e2e8f0",
                        borderRadius: "0.5rem",
                        fontSize: "0.75rem",
                      }}
                    />
                    <Bar dataKey="total" fill="#ea580c" name="Penjualan" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-slate-400 text-sm">
                  Belum ada data penjualan
                </div>
              )}
            </CardContent>
          </Card>

          {/* Low Stock Alerts */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-yellow-500" />
                Stok Minimum
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data?.lowStockItems && data.lowStockItems.length > 0 ? (
                <div className="space-y-3">
                  {data.lowStockItems.map((item) => (
                    <div
                      key={item.kode}
                      className="p-3 bg-red-50 border border-red-100 rounded-lg"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-medium text-slate-900 truncate">{item.nama}</p>
                        <Badge variant="destructive" className="text-[10px] px-1.5">
                          {item.stok}/{item.minStok}
                        </Badge>
                      </div>
                      <p className="text-[10px] text-slate-500">{item.kategori}</p>
                      <div className="mt-1.5 h-1 bg-red-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-red-500 rounded-full"
                          style={{
                            width: `${Math.min((item.stok / Math.max(item.minStok, 1)) * 100, 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-slate-400 text-sm py-8">
                  Semua stok aman ✓
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
