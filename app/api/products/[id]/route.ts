import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAccessToken } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

function getAuthUser(request: NextRequest) {
  const accessToken = request.cookies.get("access_token")?.value;
  if (!accessToken) return null;
  return verifyAccessToken(accessToken);
}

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

function mapBarangToApi(barang: {
  id: number;
  nama: string;
  kode: string;
  kategoriId: number;
  satuan: { id: number; nama: string };
  kategori: { nama: string };
  hargaBeli: unknown;
  het: unknown;
  minStok: unknown;
  stokBarang: { stok: unknown }[];
  keterangan: string | null;
  barcode: string | null;
}) {
  const stock = barang.stokBarang.reduce((sum, s) => sum + toNumber(s.stok), 0);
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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(user.aksesLevel, PERMISSIONS.VIEW_STOK)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const productId = Number(id);
    if (!productId) {
      return NextResponse.json({ success: false, error: "Invalid product ID" }, { status: 400 });
    }

    const product = await prisma.barang.findUnique({
      where: { id: productId },
      include: {
        kategori: { select: { nama: true } },
        satuan: { select: { id: true, nama: true } },
        stokBarang: { select: { stok: true } },
      },
    });

    if (!product || !product.status) {
      return NextResponse.json({ success: false, error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, product: mapBarangToApi(product) });
  } catch (error) {
    console.error("GET /api/products/[id] error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_MASTER)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const productId = Number(id);
    if (!productId) {
      return NextResponse.json({ success: false, error: "Invalid product ID" }, { status: 400 });
    }

    const body = await request.json();
    
    if (body?.buyPrice !== undefined && Number(body.buyPrice) <= 0) {
      return NextResponse.json({ success: false, error: "Harga beli tidak valid (harus > 0)" }, { status: 400 });
    }

    const existing = await prisma.barang.findUnique({ where: { id: productId } });
    if (!existing || !existing.status) {
      return NextResponse.json({ success: false, error: "Product not found" }, { status: 404 });
    }

    let satuanId: number | undefined;
    if (body?.baseUnit) {
      const baseUnit = String(body.baseUnit).trim();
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
      satuanId = satuan.id;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const product = await tx.barang.update({
        where: { id: productId },
        data: {
          nama: body?.name ? String(body.name) : undefined,
          kategoriId: body?.categoryId ? Number(body.categoryId) : undefined,
          satuanId,
          minStok: body?.minStock !== undefined ? Number(body.minStock) : undefined,
          hargaBeli: body?.buyPrice !== undefined ? Number(body.buyPrice) : undefined,
          het: body?.sellPrice !== undefined ? Number(body.sellPrice) : undefined,
          keterangan: body?.description !== undefined ? (body.description ? String(body.description) : null) : undefined,
          kode: body?.supplierCode ? String(body.supplierCode) : undefined,
        },
      });

      if (body?.stock !== undefined) {
        await tx.stokBarang.upsert({
          where: {
            barangId_lokasi: {
              barangId: product.id,
              lokasi: "Toko",
            },
          },
          update: { stok: Number(body.stock) },
          create: {
            barangId: product.id,
            lokasi: "Toko",
            stok: Number(body.stock),
          },
        });
      }

      return tx.barang.findUniqueOrThrow({
        where: { id: product.id },
        include: {
          kategori: { select: { nama: true } },
          satuan: { select: { id: true, nama: true } },
          stokBarang: { select: { stok: true } },
        },
      });
    });

    return NextResponse.json({ success: true, product: mapBarangToApi(updated) });
  } catch (error) {
    console.error("PUT /api/products/[id] error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_MASTER)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const productId = Number(id);
    if (!productId) {
      return NextResponse.json({ success: false, error: "Invalid product ID" }, { status: 400 });
    }

    await prisma.barang.update({
      where: { id: productId },
      data: { status: false },
    });

    return NextResponse.json({ success: true, message: "Product deleted" });
  } catch (error) {
    console.error("DELETE /api/products/[id] error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
