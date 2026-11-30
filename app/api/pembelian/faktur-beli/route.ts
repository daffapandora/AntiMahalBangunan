import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAccessToken } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { generateNomor } from "@/lib/nomor-dokumen";
import { assertCurrentPeriodOpen } from "@/lib/period-lock";
import { validateFakturBeliMatch } from "@/lib/domain-controllers";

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
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_FAKTUR_BELI)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const idParam = Number(request.nextUrl.searchParams.get("id") || 0);

    if (Number.isInteger(idParam) && idParam > 0) {
      const row = await prisma.fakturBeli.findUnique({
        where: { id: idParam },
        include: {
          supplier: { select: { id: true, nama: true } },
          grn: {
            include: {
              details: {
                include: { barang: { select: { id: true, nama: true } } },
                orderBy: { id: "asc" },
              },
            },
          },
        },
      });

      if (!row) {
        return NextResponse.json({ success: false, error: "Faktur beli tidak ditemukan" }, { status: 404 });
      }

      return NextResponse.json({
        success: true,
        data: {
          id: row.id,
          nomor: row.nomor,
          tanggal: row.tanggal.toISOString(),
          supplierId: row.supplier.id,
          supplier: row.supplier.nama,
          grnId: row.grnId,
          subtotal: toNumber(row.subtotal),
          total: toNumber(row.total),
          statusBayar: row.statusBayar,
          items: (row.grn?.details || []).map((d) => ({
            barangId: d.barang.id,
            barangNama: d.barang.nama,
            qty: toNumber(d.qty),
            harga: toNumber(d.harga),
          })),
        },
      });
    }

    const rows = await prisma.fakturBeli.findMany({
      include: {
        supplier: { select: { nama: true } },
        grn: { select: { nomor: true } },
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
        grnId: row.grnId,
        supplier: row.supplier.nama,
        grnNomor: row.grn?.nomor || "-",
        subtotal: toNumber(row.subtotal),
        total: toNumber(row.total),
        statusBayar: row.statusBayar,
      })),
    });
  } catch (error) {
    console.error("GET /api/pembelian/faktur-beli error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = getUser(request);
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_FAKTUR_BELI)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const grnId = body?.grnId ? Number(body.grnId) : null;
    const supplierId = Number(body?.supplierId);

    await assertCurrentPeriodOpen();

    const nomor = await generateNomor("FB", new Date());

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      let supplierIdResolved = supplierId;
      let subtotal = Number(body?.subtotal ?? 0);

      if (grnId && Number.isInteger(grnId) && grnId > 0) {
        const grn = await tx.penerimaanBarang.findUnique({
          where: { id: grnId },
          include: { details: { select: { total: true } } },
        });
        if (!grn) throw new Error("GRN tidak ditemukan");
        supplierIdResolved = grn.supplierId;
        const grnTotal = grn.details.reduce((sum, d) => sum + toNumber(d.total), 0);
        const inputInvoiceTotal =
          body?.subtotal !== undefined && body?.subtotal !== null && body?.subtotal !== ""
            ? Number(body.subtotal)
            : null;
        const { matchedTotal } = validateFakturBeliMatch(grnTotal, inputInvoiceTotal);
        subtotal = matchedTotal;
      }

      if (!Number.isInteger(supplierIdResolved) || supplierIdResolved <= 0) {
        throw new Error("Supplier wajib dipilih");
      }

      if (!Number.isFinite(subtotal) || subtotal < 0) throw new Error("Subtotal tidak valid");

      const created = await tx.fakturBeli.create({
        data: {
          nomor,
          tanggal: new Date(),
          grnId: grnId && grnId > 0 ? grnId : null,
          supplierId: supplierIdResolved,
          subtotal,
          total: subtotal,
          statusBayar: "Belum",
          keterangan: body?.keterangan ? String(body.keterangan).trim() : null,
          userId: user.id,
        },
      });

      return created;
    });

    return NextResponse.json({ success: true, id: result.id }, { status: 201 });
  } catch (error) {
    console.error("POST /api/pembelian/faktur-beli error:", error);
    if (error instanceof Error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
