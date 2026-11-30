import { Prisma } from "@prisma/client";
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
  if (value && typeof value === "object" && "toString" in value) return Number((value as { toString(): string }).toString());
  return 0;
}

export async function GET(request: NextRequest) {
  try {
    const user = getUser(request);
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_RETUR_BELI)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const rows = await prisma.returPembelian.findMany({
      include: {
        supplier: { select: { nama: true } },
        fakturBeli: { select: { nomor: true } },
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
        fakturBeli: row.fakturBeli.nomor,
        supplier: row.supplier.nama,
        total: toNumber(row.total),
      })),
    });
  } catch (error) {
    console.error("GET /api/pembelian/retur error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

interface ReturItemInput {
  barangId: number;
  qty: number;
  harga: number;
}

export async function POST(request: NextRequest) {
  try {
    const user = getUser(request);
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_RETUR_BELI)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const fakturBeliId = Number(body?.fakturBeliId);
    const itemsInput = Array.isArray(body?.items) ? (body.items as ReturItemInput[]) : [];

    if (!Number.isInteger(fakturBeliId) || fakturBeliId <= 0) {
      return NextResponse.json({ success: false, error: "Faktur beli wajib dipilih" }, { status: 400 });
    }
    if (itemsInput.length === 0) {
      return NextResponse.json({ success: false, error: "Item retur tidak boleh kosong" }, { status: 400 });
    }

    await assertCurrentPeriodOpen();

    const nomor = await generateNomor("RPB", new Date());

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const faktur = await tx.fakturBeli.findUnique({ where: { id: fakturBeliId } });
      if (!faktur) throw new Error("Faktur beli tidak ditemukan");

      const productIds = itemsInput.map((i) => Number(i.barangId));
      const products = await tx.barang.findMany({
        where: { id: { in: productIds }, status: true },
        select: { id: true, satuanId: true, nama: true },
      });
      if (products.length !== productIds.length) throw new Error("Sebagian barang tidak ditemukan");
      const map = new Map(products.map((p) => [p.id, p]));

      const normalized = itemsInput.map((item) => {
        const qty = Number(item.qty);
        const harga = Number(item.harga);
        if (!Number.isFinite(qty) || qty <= 0) throw new Error("Qty retur tidak valid");
        if (!Number.isFinite(harga) || harga < 0) throw new Error("Harga retur tidak valid");
        const product = map.get(Number(item.barangId));
        if (!product) throw new Error("Barang retur tidak valid");
        return {
          barangId: Number(item.barangId),
          satuanId: product.satuanId,
          qty,
          harga,
          total: Math.round(qty * harga * 100) / 100,
        };
      });

      for (const item of normalized) {
        const stock = await tx.stokBarang.findUnique({ where: { barangId_lokasi: { barangId: item.barangId, lokasi: "Gudang" } } });
        const available = toNumber(stock?.stok ?? 0);
        if (available < item.qty) throw new Error("Stok gudang tidak cukup untuk retur");
      }

      const total = normalized.reduce((sum, i) => sum + i.total, 0);

      const created = await tx.returPembelian.create({
        data: {
          nomor,
          tanggal: new Date(),
          fakturBeliId,
          supplierId: faktur.supplierId,
          total,
          keterangan: body?.keterangan ? String(body.keterangan).trim() : null,
          userId: user.id,
          details: { create: normalized },
        },
      });

      for (const item of normalized) {
        await tx.stokBarang.update({
          where: { barangId_lokasi: { barangId: item.barangId, lokasi: "Gudang" } },
          data: { stok: { decrement: item.qty } },
        });
      }

      return created;
    });

    return NextResponse.json({ success: true, id: result.id }, { status: 201 });
  } catch (error) {
    console.error("POST /api/pembelian/retur error:", error);
    if (error instanceof Error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
