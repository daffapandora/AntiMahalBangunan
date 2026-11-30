import { StatusPO, Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAccessToken } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { generateNomor } from "@/lib/nomor-dokumen";
import { assertCurrentPeriodOpen } from "@/lib/period-lock";

function getUser(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value;
  return token ? verifyAccessToken(token) : null;
}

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
    const user = getUser(request);
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    if (!hasPermission(user.aksesLevel, PERMISSIONS.VIEW_PEMBELIAN)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const status = request.nextUrl.searchParams.get("status") as StatusPO | null;
    const idParam = Number(request.nextUrl.searchParams.get("id") || 0);

    if (Number.isInteger(idParam) && idParam > 0) {
      const row = await prisma.purchaseOrder.findUnique({
        where: { id: idParam },
        include: {
          supplier: { select: { id: true, nama: true } },
          details: {
            include: {
              barang: { select: { id: true, nama: true } },
            },
            orderBy: { id: "asc" },
          },
        },
      });

      if (!row) {
        return NextResponse.json({ success: false, error: "PO tidak ditemukan" }, { status: 404 });
      }

      return NextResponse.json({
        success: true,
        data: {
          id: row.id,
          nomor: row.nomor,
          tanggal: row.tanggal.toISOString(),
          supplierId: row.supplier.id,
          supplier: row.supplier.nama,
          status: row.status,
          total: toNumber(row.total),
          items: row.details.map((d) => ({
            barangId: d.barang.id,
            barangNama: d.barang.nama,
            qty: toNumber(d.qty),
            qtyDiterima: toNumber(d.qtyDiterima),
            harga: toNumber(d.harga),
            qtySisa: Math.max(0, toNumber(d.qty) - toNumber(d.qtyDiterima)),
          })),
        },
      });
    }

    const rows = await prisma.purchaseOrder.findMany({
      where: { status: status ?? undefined },
      include: {
        supplier: { select: { nama: true } },
        details: { select: { qty: true, qtyDiterima: true } },
      },
      orderBy: { tanggal: "desc" },
      take: 200,
    });

    return NextResponse.json({
      success: true,
      data: rows.map((row) => ({
        id: row.id,
        nomor: row.nomor,
        tanggal: row.tanggal.toISOString(),
        supplierId: row.supplierId,
        supplier: row.supplier.nama,
        status: row.status,
        total: toNumber(row.total),
        itemCount: row.details.length,
        qtyOrdered: row.details.reduce((sum, d) => sum + toNumber(d.qty), 0),
        qtyReceived: row.details.reduce((sum, d) => sum + toNumber(d.qtyDiterima), 0),
      })),
    });
  } catch (error) {
    console.error("GET /api/pembelian/po error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

interface POItemInput {
  barangId: number;
  qty: number;
  harga: number;
}

export async function POST(request: NextRequest) {
  try {
    const user = getUser(request);
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_PO)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const supplierId = Number(body?.supplierId);
    const items = Array.isArray(body?.items) ? (body.items as POItemInput[]) : [];

    if (!Number.isInteger(supplierId) || supplierId <= 0) {
      return NextResponse.json({ success: false, error: "Supplier wajib dipilih" }, { status: 400 });
    }
    if (items.length === 0) {
      return NextResponse.json({ success: false, error: "Item PO tidak boleh kosong" }, { status: 400 });
    }

    await assertCurrentPeriodOpen();

    const nomor = await generateNomor("PO", new Date());

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const productIds = items.map((i) => Number(i.barangId));
      const products = await tx.barang.findMany({
        where: { id: { in: productIds }, status: true },
        select: { id: true, satuanId: true },
      });
      if (products.length !== productIds.length) {
        throw new Error("Sebagian barang PO tidak ditemukan");
      }
      const productMap = new Map(products.map((p) => [p.id, p]));

      const normalized = items.map((item) => {
        const qty = Number(item.qty);
        const harga = Number(item.harga);
        if (!Number.isFinite(qty) || qty <= 0) throw new Error("Qty harus > 0");
        if (!Number.isFinite(harga) || harga < 0) throw new Error("Harga tidak valid");
        const product = productMap.get(Number(item.barangId));
        if (!product) throw new Error("Barang tidak valid");
        const total = Math.round(qty * harga * 100) / 100;
        return { barangId: Number(item.barangId), satuanId: product.satuanId, qty, harga, total };
      });

      const subtotal = normalized.reduce((sum, i) => sum + i.total, 0);

      const created = await tx.purchaseOrder.create({
        data: {
          nomor,
          tanggal: new Date(),
          supplierId,
          subtotal,
          diskon: 0,
          total: subtotal,
          status: "Baru",
          keterangan: body?.keterangan ? String(body.keterangan).trim() : null,
          userId: user.id,
          details: {
            create: normalized,
          },
        },
      });

      return created;
    });

    return NextResponse.json({ success: true, id: result.id }, { status: 201 });
  } catch (error) {
    console.error("POST /api/pembelian/po error:", error);
    if (error instanceof Error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
