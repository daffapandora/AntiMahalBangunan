"use client";

import { useState, useEffect } from "react";
import {
  ShoppingCart,
  AlertTriangle,
  DollarSign,
  Package,
  RefreshCw,
  CreditCard,
  ClipboardList,
  BarChart3,
  Users,
  ArrowUpRight,
  Receipt,
  CheckCircle2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  recentTransactions?: {
    id: number;
    nomor: string;
    tanggal: string;
    customerNama: string;
    kasirNama: string;
    total: number;
    tipeBayar: string;
    statusBayar: string;
    itemCount: number;
  }[];
}

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);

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

  useEffect(() => {
    const fetchMe = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const userRes = await res.json();
          if (userRes.success && userRes.user) {
            setUserRole(userRes.user.aksesLevel);
          }
        }
      } catch (err) {
        console.error("Failed to fetch user role:", err);
      }
    };
    fetchMe();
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
        <div className="flex h-96 items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-slate-900 border-t-transparent mx-auto mb-3" />
            <p className="text-slate-500 text-xs">Memuat ringkasan toko...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Ringkasan Operasional
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Status penjualan dan inventaris toko hari ini
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="gap-1.5 text-xs font-medium border-slate-200 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-slate-700" : "text-slate-500"}`} />
            <span>Segarkan</span>
          </Button>
        </div>

        {/* Apple HIG KPI Metric Cards */}
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {/* Penjualan Hari Ini */}
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Penjualan Hari Ini
              </span>
              <DollarSign className="h-4 w-4 text-slate-400" />
            </div>
            <div>
              <div className="text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {formatCurrency(kpi.totalPenjualanHariIni)}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {formatNumber(kpi.jumlahTransaksiHariIni)} transaksi kasir
              </p>
            </div>
          </div>

          {/* Pembelian Hari Ini */}
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Pembelian Material
              </span>
              <ShoppingCart className="h-4 w-4 text-slate-400" />
            </div>
            <div>
              <div className="text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {formatCurrency(kpi.totalPembelianHariIni)}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Faktur masuk dari supplier</p>
            </div>
          </div>

          {/* Piutang Jatuh Tempo */}
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Piutang Jatuh Tempo
              </span>
              <CreditCard className="h-4 w-4 text-slate-400" />
            </div>
            <div>
              <div className="text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {formatCurrency(kpi.piutangJatuhTempo.nilai)}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {kpi.piutangJatuhTempo.jumlah} faktur tertagih
              </p>
            </div>
          </div>

          {/* Hutang Jatuh Tempo */}
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Hutang Supplier
              </span>
              <ClipboardList className="h-4 w-4 text-slate-400" />
            </div>
            <div>
              <div className="text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {formatCurrency(kpi.hutangJatuhTempo.nilai)}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {kpi.hutangJatuhTempo.jumlah} faktur tempo
              </p>
            </div>
          </div>

          {/* Stok Minimum */}
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Batas Stok Minimum
              </span>
              <AlertTriangle className={`h-4 w-4 ${kpi.stokMinimumCount > 0 ? "text-amber-500" : "text-slate-400"}`} />
            </div>
            <div>
              <div className="text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {kpi.stokMinimumCount} item
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {kpi.stokMinimumCount > 0 ? "Perlu restock segera" : "Stok gudang aman"}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Access Module Cards (No Stacked Text Slop) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Modul Cepat
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Kelola Transaksi */}
            <Link
              href="/admin/transactions"
              className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50 transition-all shadow-2xs flex flex-col justify-between group"
            >
              <div>
                <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 mb-3 group-hover:scale-105 transition-transform">
                  <Receipt className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 group-hover:text-slate-700">
                  Transaksi Penjualan
                </h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  Riwayat faktur kasir, status lunas, dan arsip nota
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-slate-500 group-hover:text-slate-900">
                <span>{kpi.jumlahTransaksiHariIni} transaksi hari ini</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </div>
            </Link>

            {/* Kelola Inventaris */}
            <Link
              href="/admin/inventory"
              className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50 transition-all shadow-2xs flex flex-col justify-between group"
            >
              <div>
                <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 mb-3 group-hover:scale-105 transition-transform">
                  <Package className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 group-hover:text-slate-700">
                  Katalog & Stok
                </h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  Stok toko, gudang material, satuan konversi & mutasi
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-slate-500 group-hover:text-slate-900">
                <span>
                  {kpi.stokMinimumCount > 0 ? `${kpi.stokMinimumCount} perlu restock` : "Semua aman"}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </div>
            </Link>

            {/* Laporan Penjualan */}
            <Link
              href="/admin/reports"
              className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50 transition-all shadow-2xs flex flex-col justify-between group"
            >
              <div>
                <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 mb-3 group-hover:scale-105 transition-transform">
                  <BarChart3 className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 group-hover:text-slate-700">
                  Laporan & Analitik
                </h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  Rekapitulasi omzet berkala, laba kotor & arus kas
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-slate-500 group-hover:text-slate-900">
                <span>Lihat performa</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </div>
            </Link>

            {/* Kelola Pengguna */}
            {userRole === "Manager" ? (
              <Link
                href="/admin/users"
                className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50 transition-all shadow-2xs flex flex-col justify-between group"
              >
                <div>
                  <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 mb-3 group-hover:scale-105 transition-transform">
                    <Users className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 group-hover:text-slate-700">
                    Manajemen Pengguna
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    Akun staf kasir, admin gudang & otorisasi RBAC
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-slate-500 group-hover:text-slate-900">
                  <span>Level Manager</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            ) : (
              <div className="p-4 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200 flex flex-col justify-between opacity-70">
                <div>
                  <div className="w-8 h-8 rounded-xl bg-slate-200 flex items-center justify-center text-slate-500 mb-3">
                    <Users className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-medium text-slate-600">Manajemen Pengguna</h3>
                  <p className="text-xs text-slate-400 mt-1">Khusus hak akses Manager</p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-200 text-xs text-slate-400">
                  Otorisasi terbatas
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Chart & Alerts */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Penjualan 7 Hari Chart */}
          <Card className="lg:col-span-2 border-slate-200/80 rounded-2xl shadow-2xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-slate-900">
                Penjualan 7 Hari Terakhir
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data?.penjualan7Hari && data.penjualan7Hari.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={data.penjualan7Hari} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-slate-100" />
                    <XAxis dataKey="tanggal" className="text-[11px]" tickLine={false} axisLine={false} />
                    <YAxis
                      className="text-[11px]"
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => `${(v / 1000000).toFixed(1)}jt`}
                    />
                    <Tooltip
                      formatter={(value) => formatCurrency(value as number)}
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        color: "#fff",
                        border: "none",
                        borderRadius: "0.75rem",
                        fontSize: "0.75rem",
                        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
                      }}
                    />
                    <Bar dataKey="total" fill="#0f172a" name="Penjualan" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-60 flex items-center justify-center text-slate-400 text-xs">
                  Belum ada data penjualan 7 hari terakhir
                </div>
              )}
            </CardContent>
          </Card>

          {/* Low Stock Alerts */}
          <Card className="border-slate-200/80 rounded-2xl shadow-2xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-slate-900 flex items-center justify-between">
                <span>Peringatan Stok</span>
                <span className="text-[11px] font-normal text-slate-400">
                  {data?.lowStockItems?.length || 0} item
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data?.lowStockItems && data.lowStockItems.length > 0 ? (
                <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-1">
                  {data.lowStockItems.map((item) => (
                    <div
                      key={item.kode}
                      className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-medium text-slate-900 truncate max-w-[65%]">
                          {item.nama}
                        </p>
                        <span className="text-[10px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                          {item.stok}/{item.minStok}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5">
                        <span>{item.kategori}</span>
                        <Link
                          href="/admin/pembelian/po"
                          className="text-slate-700 hover:text-slate-900 font-medium"
                        >
                          Pesan PO &rarr;
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-slate-400 text-xs py-10 flex flex-col items-center gap-1.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  <span>Semua stok barang memenuhi batas aman</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Transaksi Penjualan Terbaru */}
        <Card className="border-slate-200/80 rounded-2xl shadow-2xs">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-sm font-semibold text-slate-900">
                Transaksi Kasir Terbaru
              </CardTitle>
              <p className="text-xs text-slate-400 mt-0.5">
                5 transaksi terakhir yang tercatat di toko
              </p>
            </div>
            <Link href="/admin/transactions">
              <Button
                variant="outline"
                size="sm"
                className="text-xs border-slate-200 hover:bg-slate-50 gap-1 font-medium"
              >
                <span>Semua Transaksi</span>
                <ArrowUpRight className="h-3 w-3" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {data?.recentTransactions && data.recentTransactions.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 font-medium text-[11px]">
                      <th className="pb-2.5 font-medium">No. Faktur</th>
                      <th className="pb-2.5 font-medium">Waktu</th>
                      <th className="pb-2.5 font-medium">Pelanggan</th>
                      <th className="pb-2.5 font-medium">Kasir</th>
                      <th className="pb-2.5 font-medium">Metode</th>
                      <th className="pb-2.5 font-medium text-right">Total</th>
                      <th className="pb-2.5 font-medium text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100/70">
                    {data.recentTransactions.map((trx) => (
                      <tr key={trx.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-2.5 font-mono font-medium text-slate-900">
                          {trx.nomor}
                        </td>
                        <td className="py-2.5 text-slate-500 whitespace-nowrap">
                          {new Date(trx.tanggal).toLocaleDateString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="py-2.5 text-slate-800 font-medium truncate max-w-[150px]">
                          {trx.customerNama}
                        </td>
                        <td className="py-2.5 text-slate-500">
                          {trx.kasirNama}
                        </td>
                        <td className="py-2.5">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700">
                            {trx.tipeBayar}
                          </span>
                        </td>
                        <td className="py-2.5 font-semibold text-slate-900 text-right tabular-nums whitespace-nowrap">
                          {formatCurrency(trx.total)}
                        </td>
                        <td className="py-2.5 text-center">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                              trx.statusBayar === "LUNAS" || trx.statusBayar === "Lunas"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {trx.statusBayar}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-8 text-center text-slate-400 text-xs">
                Belum ada transaksi penjualan yang tercatat hari ini
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
