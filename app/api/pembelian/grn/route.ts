import { StatusPO, Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAccessToken } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { generateNomor } from "@/lib/nomor-dokumen";
import { assertCurrentPeriodOpen } from "@/lib/period-lock";
import { appCache } from "@/lib/cache";
import {
  calculateGrnWarehouseIncrement,
  resolvePurchaseOrderStatus,
} from "@/lib/domain-controllers";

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

function resolvePOStatus(details: Array<{ qty: unknown; qtyDiterima: unknown }>): StatusPO {
  return resolvePurchaseOrderStatus(
    details.map((d) => ({ qty: toNumber(d.qty), qtyDiterima: toNumber(d.qtyDiterima) }))
  );
}

export async function GET(request: NextRequest) {
  try {
    const user = getUser(request);
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_PENERIMAAN)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const rows = await prisma.penerimaanBarang.findMany({
      include: {
        supplier: { select: { nama: true } },
        po: { select: { nomor: true } },
        details: { select: { qty: true, total: true } },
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
        supplier: row.supplier.nama,
        poNomor: row.po?.nomor || "-",
        total: row.details.reduce((sum, d) => sum + toNumber(d.total), 0),
      })),
    });
  } catch (error) {
    console.error("GET /api/pembelian/grn error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

interface GRNItemInput {
  barangId: number;
  qty: number;
  harga: number;
}

export async function POST(request: NextRequest) {
  try {
    const user = getUser(request);
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_PENERIMAAN)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const poId = body?.poId ? Number(body.poId) : null;
    const supplierIdInput = body?.supplierId ? Number(body.supplierId) : null;
    const itemsInput = Array.isArray(body?.items) ? (body.items as GRNItemInput[]) : [];

    if (itemsInput.length === 0) {
      return NextResponse.json({ success: false, error: "Item penerimaan tidak boleh kosong" }, { status: 400 });
    }

    await assertCurrentPeriodOpen();

    const nomor = await generateNomor("GRN", new Date());

    const created = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      let supplierId = supplierIdInput;
      let po: { id: number; supplierId: number } | null = null;

      if (poId && Number.isInteger(poId) && poId > 0) {
        po = await tx.purchaseOrder.findUnique({ where: { id: poId }, select: { id: true, supplierId: true } });
        if (!po) throw new Error("PO tidak ditemukan");
        supplierId = po.supplierId;
      }

      if (!supplierId || !Number.isInteger(supplierId) || supplierId <= 0) {
        throw new Error("Supplier wajib dipilih");
      }

      const productIds = itemsInput.map((i) => Number(i.barangId));
      const products = await tx.barang.findMany({
        where: { id: { in: productIds }, status: true },
        select: { id: true, satuanId: true, satuan: { select: { konversi: true } } },
      });
      if (products.length !== productIds.length) throw new Error("Sebagian barang tidak ditemukan");
      const productMap = new Map(products.map((p) => [p.id, p]));

      const normalized = itemsInput.map((item) => {
        const qty = Number(item.qty);
        const harga = Number(item.harga);
        if (!Number.isFinite(qty) || qty <= 0) throw new Error("Qty tidak valid");
        if (!Number.isFinite(harga) || harga < 0) throw new Error("Harga tidak valid");
        const product = productMap.get(Number(item.barangId));
        if (!product) throw new Error("Barang tidak valid");
        const konversi = toNumber(product.satuan?.konversi ?? 1);
        const qtyDasar = calculateGrnWarehouseIncrement(qty, konversi > 0 ? konversi : 1);
        return {
          barangId: Number(item.barangId),
          satuanId: product.satuanId,
          qty,
          qtyDasar,
          harga,
          total: Math.round(qty * harga * 100) / 100,
        };
      });

      const grn = await tx.penerimaanBarang.create({
        data: {
          nomor,
          tanggal: new Date(),
          poId: po?.id ?? null,
          supplierId,
          keterangan: body?.keterangan ? String(body.keterangan).trim() : null,
          userId: user.id,
          details: {
            create: normalized.map(({ barangId, satuanId, qty, harga, total }) => ({
              barangId,
              satuanId,
              qty,
              harga,
              total,
            })),
          },
        },
      });

      for (const item of normalized) {
        // BR-02 & BR-08: Tambah stok lokasi Gudang berdasarkan kuantitas satuan dasar
        await tx.stokBarang.upsert({
          where: { barangId_lokasi: { barangId: item.barangId, lokasi: "Gudang" } },
          update: { stok: { increment: item.qtyDasar } },
          create: { barangId: item.barangId, lokasi: "Gudang", stok: item.qtyDasar },
        });

        if (po?.id) {
          await tx.purchaseOrderDetail.updateMany({
            where: { poId: po.id, barangId: item.barangId },
            data: { qtyDiterima: { increment: item.qty } },
          });
        }
      }

      if (po?.id) {
        const details = await tx.purchaseOrderDetail.findMany({ where: { poId: po.id }, select: { qty: true, qtyDiterima: true } });
        const nextStatus = resolvePOStatus(details);
        await tx.purchaseOrder.update({ where: { id: po.id }, data: { status: nextStatus } });
      }

      return grn;
    });

    await appCache.invalidatePrefix("products:");

    return NextResponse.json({ success: true, id: created.id }, { status: 201 });
  } catch (error) {
    console.error("POST /api/pembelian/grn error:", error);
    if (error instanceof Error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
