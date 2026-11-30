import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAccessToken } from "@/lib/auth";
import { hasAnyPermission, PERMISSIONS } from "@/lib/permissions";

type SalesRow = {
  month: string;
  sales: number;
  profit: number;
  transactions: number;
};

type CategoryRow = {
  name: string;
  value: number;
};

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  if (typeof value === "bigint") return Number(value);
  if (value && typeof value === "object" && "toString" in value) {
    return Number((value as { toString(): string }).toString());
  }
  return 0;
}

function parseMonths(raw: string | null): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 6;
  return Math.min(24, Math.max(1, Math.floor(parsed)));
}

export async function GET(request: NextRequest) {
  try {
    const accessToken = request.cookies.get("access_token")?.value;
    const user = accessToken ? verifyAccessToken(accessToken) : null;

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (
      !hasAnyPermission(user.aksesLevel, [
        PERMISSIONS.VIEW_LAPORAN_INVENTORY,
        PERMISSIONS.VIEW_LAPORAN_KEUANGAN,
      ])
    ) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const months = parseMonths(request.nextUrl.searchParams.get("months"));

    const monthlySales = await prisma.$queryRaw<Array<{ month: string; sales: number; profit: number; transactions: number }>>`
      SELECT
        TO_CHAR(DATE_TRUNC('month', fj.tanggal), 'Mon YY') AS month,
        COALESCE(SUM(fd.total::numeric), 0)::float AS sales,
        COALESCE(SUM((fd.total::numeric) - (fd.qty::numeric * b.harga_beli::numeric)), 0)::float AS profit,
        COUNT(DISTINCT fj.id)::int AS transactions
      FROM faktur_jual fj
      INNER JOIN faktur_jual_detail fd ON fd.fj_id = fj.id
      INNER JOIN barang b ON b.id = fd.barang_id
      WHERE fj.tanggal >= (DATE_TRUNC('month', CURRENT_DATE) - (${months - 1} * INTERVAL '1 month'))
      GROUP BY DATE_TRUNC('month', fj.tanggal)
      ORDER BY DATE_TRUNC('month', fj.tanggal) ASC
    `;

    const categorySalesRaw = await prisma.$queryRaw<Array<{ name: string; value: number }>>`
      SELECT
        COALESCE(k.nama, 'Tanpa Kategori') AS name,
        COALESCE(SUM(fd.total::numeric), 0)::float AS value
      FROM faktur_jual fj
      INNER JOIN faktur_jual_detail fd ON fd.fj_id = fj.id
      INNER JOIN barang b ON b.id = fd.barang_id
      LEFT JOIN kategori k ON k.id = b.kategori_id
      WHERE fj.tanggal >= (DATE_TRUNC('month', CURRENT_DATE) - (${months - 1} * INTERVAL '1 month'))
      GROUP BY k.nama
      HAVING COALESCE(SUM(fd.total::numeric), 0) > 0
      ORDER BY value DESC
      LIMIT 8
    `;

    const salesData: SalesRow[] = monthlySales.map((row) => ({
      month: row.month,
      sales: toNumber(row.sales),
      profit: toNumber(row.profit),
      transactions: toNumber(row.transactions),
    }));

    const totalCategorySales = categorySalesRaw.reduce((sum, row) => sum + toNumber(row.value), 0);
    const categorySales = categorySalesRaw.map((row): CategoryRow & { percentage: number } => {
      const value = toNumber(row.value);
      return {
        name: row.name,
        value,
        percentage: totalCategorySales > 0 ? Math.round((value / totalCategorySales) * 10000) / 100 : 0,
      };
    });

    const totalSales = salesData.reduce((sum, row) => sum + row.sales, 0);
    const totalProfit = salesData.reduce((sum, row) => sum + row.profit, 0);
    const avgMargin = totalSales > 0 ? Math.round((totalProfit / totalSales) * 10000) / 100 : 0;

    const bestCategory = categorySales[0] ?? { name: "N/A", value: 0, percentage: 0 };

    return NextResponse.json({
      success: true,
      summary: {
        totalSales,
        totalProfit,
        avgMargin,
        bestCategory: bestCategory.name,
        bestCategorySales: bestCategory.value,
      },
      salesData,
      categorySales,
    });
  } catch (error) {
    console.error("GET /api/admin/reports error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
