import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  if (value && typeof value === "object" && "toString" in value) {
    return Number((value as { toString(): string }).toString());
  }
  return 0;
}

export async function GET(request: NextRequest) {
  try {
    const { user, newAccessToken } = await getAuthenticatedUser(request);

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(user.aksesLevel, PERMISSIONS.VIEW_STOK)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const q = request.nextUrl.searchParams.get("q")?.trim() || "";
    if (q.length < 1) {
      return NextResponse.json({ success: true, data: [] });
    }

    const products = await prisma.barang.findMany({
      where: {
        status: true,
        OR: [
          { nama: { contains: q, mode: "insensitive" } },
          { kode: { contains: q, mode: "insensitive" } },
          { barcode: { contains: q, mode: "insensitive" } },
        ],
      },
      include: {
        kategori: { select: { nama: true } },
        satuan: { select: { id: true, nama: true } },
        stokBarang: { where: { lokasi: "Toko" }, select: { stok: true } },
      },
      take: 20,
      orderBy: { nama: "asc" },
    });

    const response = NextResponse.json({
      success: true,
      data: products.map((p) => ({
        id: String(p.id),
        name: p.nama,
        sku: p.kode,
        category: p.kategori.nama,
        unit: p.satuan.nama,
        unitId: String(p.satuan.id),
        conversionFactor: 1,
        price: toNumber(p.het),
        stock: toNumber(p.stokBarang[0]?.stok ?? 0),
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
    console.error("GET /api/pos/search error:", error);
    return NextResponse.json({ success: false, error: "Search failed" }, { status: 500 });
  }
}
