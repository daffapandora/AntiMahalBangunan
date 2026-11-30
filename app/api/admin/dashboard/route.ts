// app/api/admin/dashboard/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

export async function GET(request: NextRequest) {
  try {
    const { user, newAccessToken } = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(user.aksesLevel, PERMISSIONS.VIEW_DASHBOARD)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [
      penjualanHariIni,
      pembelianHariIni,
      piutangJT,
      hutangJT,
      stokMinItems,
      penjualan7Hari,
      lowStockItems,
      recentTransactions,
    ] = await Promise.all([
      // KPI: Penjualan hari ini
      prisma.fakturJual.aggregate({
        where: {
          tanggal: { gte: today, lt: tomorrow },
          total: { gt: 0 },
        },
        _sum: { total: true },
        _count: true,
      }),
      // KPI: Pembelian hari ini
      prisma.fakturBeli.aggregate({
        where: {
          tanggal: { gte: today, lt: tomorrow },
          total: { gt: 0 },
        },
        _sum: { total: true },
      }),
      // KPI: Piutang jatuh tempo
      prisma.fakturJual.aggregate({
        where: {
          tipeBayar: "Piutang",
          statusBayar: { not: "Lunas" },
          tglJatuhTempo: { lte: today },
        },
        _sum: { total: true },
        _count: true,
      }),
      // KPI: Hutang jatuh tempo
      prisma.fakturBeli.aggregate({
        where: {
          statusBayar: { not: "Lunas" },
        },
        _sum: { total: true },
        _count: true,
      }),
      // KPI: Stok minimum count
      prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(*) as count FROM barang b
        LEFT JOIN (
          SELECT barang_id, SUM(stok) as total_stok
          FROM stok_barang GROUP BY barang_id
        ) s ON b.id = s.barang_id
        WHERE b.status = true AND COALESCE(s.total_stok, 0) <= b.min_stok
      `,
      // Chart: Penjualan 7 hari terakhir
      prisma.$queryRaw<Array<{ tanggal: string; total: number }>>`
        SELECT
          TO_CHAR(tanggal, 'DD/MM') as tanggal,
          COALESCE(SUM(total::numeric), 0)::float as total
        FROM faktur_jual
        WHERE tanggal >= ${sevenDaysAgo}::date AND tanggal < ${tomorrow}::date
        GROUP BY tanggal
        ORDER BY tanggal
      `,
      // Low stock items
      prisma.$queryRaw<Array<{
        kode: string;
        nama: string;
        kategori_nama: string;
        total_stok: number;
        min_stok: number;
      }>>`
        SELECT b.kode, b.nama, k.nama as kategori_nama,
          COALESCE(s.total_stok, 0)::float as total_stok,
          b.min_stok::float as min_stok
        FROM barang b
        LEFT JOIN kategori k ON b.kategori_id = k.id
        LEFT JOIN (
          SELECT barang_id, SUM(stok) as total_stok
          FROM stok_barang GROUP BY barang_id
        ) s ON b.id = s.barang_id
        WHERE b.status = true AND COALESCE(s.total_stok, 0) <= b.min_stok
        ORDER BY COALESCE(s.total_stok, 0) - b.min_stok ASC
        LIMIT 8
      `,
      // Recent transactions (latest 5)
      prisma.fakturJual.findMany({
        take: 5,
        orderBy: { id: "desc" },
        include: {
          customer: { select: { nama: true } },
          user: { select: { namaLogin: true } },
          details: { select: { id: true } },
        },
      }),
    ]);

    const stokMinCount = Number(stokMinItems[0]?.count || 0);

    const response = NextResponse.json({
      success: true,
      kpi: {
        totalPenjualanHariIni: Number(penjualanHariIni._sum.total || 0),
        jumlahTransaksiHariIni: penjualanHariIni._count,
        totalPembelianHariIni: Number(pembelianHariIni._sum.total || 0),
        piutangJatuhTempo: {
          jumlah: piutangJT._count,
          nilai: Number(piutangJT._sum.total || 0),
        },
        hutangJatuhTempo: {
          jumlah: hutangJT._count,
          nilai: Number(hutangJT._sum.total || 0),
        },
        stokMinimumCount: stokMinCount,
      },
      penjualan7Hari,
      lowStockItems: lowStockItems.map((item) => ({
        kode: item.kode,
        nama: item.nama,
        kategori: item.kategori_nama,
        stok: item.total_stok,
        minStok: item.min_stok,
      })),
      recentTransactions: recentTransactions.map((fj) => ({
        id: fj.id,
        nomor: fj.nomor,
        tanggal: fj.tanggal.toISOString(),
        customerNama: fj.customer?.nama || "Umum",
        kasirNama: fj.user?.namaLogin || "Kasir",
        total: Number(fj.total),
        tipeBayar: fj.tipeBayar,
        statusBayar: fj.statusBayar,
        itemCount: fj.details.length,
      })),
    });

    if (newAccessToken) {
      response.cookies.set("access_token", newAccessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60,
        path: "/",
      });
    }

    return response;
  } catch (error) {
    console.error("Dashboard API error:", error);
    return NextResponse.json(
      { success: false, error: "Gagal memuat dashboard." },
      { status: 500 }
    );
  }
}
