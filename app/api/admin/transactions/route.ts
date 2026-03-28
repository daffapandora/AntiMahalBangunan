import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAccessToken } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  if (value && typeof value === "object" && "toString" in value) {
    return Number((value as { toString(): string }).toString());
  }
  return 0;
}

function mapPaymentMethod(tipe: string): string {
  switch (tipe) {
    case "Tunai":
      return "Cash";
    case "Piutang":
      return "Piutang";
    case "BayarDitempat":
      return "Transfer";
    case "Debit":
      return "Transfer";
    default:
      return tipe;
  }
}

export async function GET(request: NextRequest) {
  try {
    const accessToken = request.cookies.get("access_token")?.value;
    const user = accessToken ? verifyAccessToken(accessToken) : null;

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(user.aksesLevel, PERMISSIONS.VIEW_PENJUALAN)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const sp = request.nextUrl.searchParams;
    const paymentMethod = sp.get("paymentMethod");
    const startDate = sp.get("startDate");
    const endDate = sp.get("endDate");

    const where: {
      tanggal?: {
        gte?: Date;
        lte?: Date;
      };
      tipeBayar?: "Tunai" | "Piutang" | "BayarDitempat" | "Debit";
    } = {};

    if (startDate || endDate) {
      where.tanggal = {};
      if (startDate) {
        where.tanggal.gte = new Date(`${startDate}T00:00:00`);
      }
      if (endDate) {
        where.tanggal.lte = new Date(`${endDate}T23:59:59`);
      }
    }

    if (paymentMethod && paymentMethod !== "all") {
      if (paymentMethod === "Cash") where.tipeBayar = "Tunai";
      if (paymentMethod === "Transfer") where.tipeBayar = "Debit";
      if (paymentMethod === "QRIS") where.tipeBayar = "Debit";
    }

    const transactions = await prisma.fakturJual.findMany({
      where,
      include: {
        customer: {
          select: { nama: true },
        },
        user: {
          select: { namaLogin: true },
        },
        details: {
          include: {
            barang: {
              select: { nama: true },
            },
          },
        },
      },
      orderBy: { tanggal: "desc" },
      take: 200,
    });

    return NextResponse.json({
      success: true,
      transactions: transactions.map((t) => ({
        id: String(t.id),
        invoiceNo: t.nomor,
        date: t.tanggal.toISOString(),
        customer: t.customer?.nama || "Customer Umum",
        cashier: t.user?.namaLogin || "-",
        items: t.details.length,
        paymentMethod: mapPaymentMethod(t.tipeBayar),
        subtotal: toNumber(t.subtotal),
        discount: toNumber(t.diskon),
        total: toNumber(t.total),
        itemDetails: t.details.map((d) => ({
          name: d.barang.nama,
          quantity: toNumber(d.qty),
          price: toNumber(d.harga),
          subtotal: toNumber(d.total),
        })),
      })),
    });
  } catch (error) {
    console.error("GET /api/admin/transactions error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
