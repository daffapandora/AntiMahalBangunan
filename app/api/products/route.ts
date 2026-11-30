import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { appCache } from "@/lib/cache";

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  if (value && typeof value === "object" && "toString" in value) {
    return Number((value as { toString(): string }).toString());
  }
  return 0;
}

function makeSatuanCode(name: string): string {
  const clean = name.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return clean.slice(0, 6) || `SAT${Date.now().toString().slice(-4)}`;
}

function mapBarangToApi(
  barang: {
    id: number;
    nama: string;
    kode: string;
    kategoriId: number;
    satuan: { id: number; nama: string };
    kategori: { nama: string };
    hargaBeli: unknown;
    het: unknown;
    minStok: unknown;
    stokBarang: { lokasi?: string; stok: unknown }[];
    keterangan: string | null;
    barcode: string | null;
  },
  requestedLocation?: string | null
) {
  const stockToko = toNumber(barang.stokBarang.find((s) => s.lokasi === "Toko")?.stok ?? 0);
  const stockGudang = toNumber(barang.stokBarang.find((s) => s.lokasi === "Gudang")?.stok ?? 0);
  const totalStock = barang.stokBarang.reduce((sum, s) => sum + toNumber(s.stok), 0);

  // If specific location requested (e.g. Toko for POS), use that location's stock as primary
  const stock = requestedLocation
    ? toNumber(barang.stokBarang.find((s) => s.lokasi === requestedLocation)?.stok ?? 0)
    : totalStock;

  const buyPrice = toNumber(barang.hargaBeli);
  const sellPrice = toNumber(barang.het);

  return {
    id: String(barang.id),
    image: null,
    name: barang.nama,
    supplierCode: barang.kode,
    supplierName: null,
    description: barang.keterangan,
    categoryId: barang.kategoriId,
    category: { name: barang.kategori.nama },
    baseUnit: barang.satuan.nama,
    stock,
    stockToko,
    stockGudang,
    totalStock,
    minStock: toNumber(barang.minStok),
    units: [
      {
        id: String(barang.satuan.id),
        name: barang.satuan.nama,
        conversionFactor: 1,
        buyPrice,
        sellPrice,
        barcode: barang.barcode,
        isActive: true,
      },
    ],
  };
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

    const search = request.nextUrl.searchParams.get("search")?.trim() || "";
    const location = request.nextUrl.searchParams.get("location")?.trim() || null;
    const cacheKey = `products:list:${search.toLowerCase() || "all"}:${location || "all"}`;

    const apiProducts = await appCache.getOrSet(
      cacheKey,
      async () => {
        const products = await prisma.barang.findMany({
          where: {
            status: true,
            ...(search
              ? {
                  OR: [
                    { nama: { contains: search, mode: "insensitive" } },
                    { kode: { contains: search, mode: "insensitive" } },
                  ],
                }
              : {}),
          },
          include: {
            kategori: { select: { nama: true } },
            satuan: { select: { id: true, nama: true } },
            stokBarang: { select: { lokasi: true, stok: true } },
          },
          orderBy: { nama: "asc" },
        });

        return products.map((p) => mapBarangToApi(p, location));
      },
      30, // 30s fresh TTL
      120 // 120s stale-while-revalidate window
    );

    const response = NextResponse.json({
      success: true,
      products: apiProducts,
    });

    response.headers.set("Cache-Control", "private, max-age=15, stale-while-revalidate=60");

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
    console.error("GET /api/products error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_MASTER)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const name = String(body?.name ?? "").trim();
    const categoryId = Number(body?.categoryId);
    const baseUnit = String(body?.baseUnit ?? "").trim();

    if (!name || !categoryId || !baseUnit) {
      return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 });
    }

    const satuan =
      (await prisma.satuan.findFirst({
        where: { nama: { equals: baseUnit, mode: "insensitive" } },
      })) ||
      (await prisma.satuan.create({
        data: {
          kode: makeSatuanCode(baseUnit),
          nama: baseUnit,
          status: true,
          createdBy: user.id,
        },
      }));

    const kode = String(body?.supplierCode ?? `BRG${Date.now().toString().slice(-8)}`);
    const stock = Number(body?.stock ?? 0);
    const minStock = Number(body?.minStock ?? 0);

    const primaryUnit = Array.isArray(body?.units) && body.units.length > 0 ? body.units[0] : null;
    const sellPrice = Number(body?.sellPrice ?? primaryUnit?.sellPrice ?? 0);
    const buyPrice = Number(body?.buyPrice ?? primaryUnit?.buyPrice ?? sellPrice);

    if (buyPrice <= 0) {
      return NextResponse.json({ success: false, error: "Harga beli tidak valid (harus > 0)" }, { status: 400 });
    }

    const created = await prisma.$transaction(async (tx) => {
      const barang = await tx.barang.create({
        data: {
          kode,
          nama: name,
          kategoriId: categoryId,
          satuanId: satuan.id,
          hargaBeli: buyPrice,
          het: sellPrice,
          hargaMini: sellPrice,
          minStok: minStock,
          barcode: primaryUnit?.barcode ?? null,
          keterangan: body?.description ? String(body.description) : null,
          status: true,
          createdBy: user.id,
        },
        include: {
          kategori: { select: { nama: true } },
          satuan: { select: { id: true, nama: true } },
          stokBarang: { select: { stok: true } },
        },
      });

      await tx.stokBarang.upsert({
        where: {
          barangId_lokasi: {
            barangId: barang.id,
            lokasi: "Toko",
          },
        },
        update: { stok: stock },
        create: {
          barangId: barang.id,
          lokasi: "Toko",
          stok: stock,
        },
      });

      const refreshed = await tx.barang.findUniqueOrThrow({
        where: { id: barang.id },
        include: {
          kategori: { select: { nama: true } },
          satuan: { select: { id: true, nama: true } },
          stokBarang: { select: { stok: true } },
        },
      });

      return refreshed;
    });

    // Invalidate product catalog cache on mutation
    await appCache.invalidatePrefix("products:");

    return NextResponse.json({ success: true, product: mapBarangToApi(created) }, { status: 201 });
  } catch (error) {
    console.error("POST /api/products error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
