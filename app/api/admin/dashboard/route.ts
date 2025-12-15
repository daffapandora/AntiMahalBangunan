// app/api/admin/dashboard/route.ts
// Admin dashboard statistics

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyToken, isAdmin } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("auth-token")?.value;
    const user = token ? verifyToken(token) : null;

    if (!user || !isAdmin(user)) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Get today's date range
    const now = new Date();
    const startOfDay = new Date(now.setHours(0, 0, 0, 0));
    const endOfDay = new Date(now.setHours(23, 59, 59, 999));

    // Fetch dashboard statistics
    const [todayTransactions, lowStockProducts, recentTransactions] = await Promise.all([
      // Today's sales summary
      prisma.transaction.aggregate({
        where: {
          createdAt: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
        _sum: { total: true },
        _count: true,
      }),

      // Low stock alerts
      prisma.product.findMany({
        where: {
          isActive: true,
          stock: {
            lte: prisma.product.fields.minStock,
          },
        },
        select: {
          id: true,
          name: true,
          stock: true,
          minStock: true,
          baseUnit: true,
        },
        orderBy: { stock: "asc" },
        take: 10,
      }),

      // Recent transactions
      prisma.transaction.findMany({
        include: {
          cashier: {
            select: { name: true },
          },
          items: {
            select: { id: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

    // Calculate top products (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const topProductsData = await prisma.transactionItem.groupBy({
      by: ["productId"],
      where: {
        transaction: {
          createdAt: { gte: sevenDaysAgo },
        },
      },
      _sum: {
        quantity: true,
        subtotal: true,
      },
      orderBy: {
        _sum: {
          subtotal: "desc",
        },
      },
      take: 5,
    });

    // Get product names for top products
    const topProducts = await Promise.all(
      topProductsData.map(async (item: any) => {
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
          select: { name: true },
        });
        return {
          productName: product?.name || "Unknown",
          totalSold: item._sum.quantity || 0,
          revenue: item._sum.subtotal || 0,
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: {
        todaySales: todayTransactions._sum.total || 0,
        todayTransactions: todayTransactions._count || 0,
        lowStockCount: lowStockProducts.length,
        topProducts,
        lowStockProducts,
        recentTransactions: recentTransactions.map((t: any) => ({
          id: t.id,
          invoiceNo: t.invoiceNo,
          total: t.total,
          cashierName: t.cashier?.name || "Unknown",
          createdAt: t.createdAt,
          itemCount: t.items.length,
        })),
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}
