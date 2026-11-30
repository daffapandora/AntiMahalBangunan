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
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_PELUNASAN_HUTANG)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const supplierId = Number(request.nextUrl.searchParams.get("supplierId") || 0);
    const mode = request.nextUrl.searchParams.get("mode") || "history";

    if (mode === "open-faktur") {
      if (!Number.isInteger(supplierId) || supplierId <= 0) {
        return NextResponse.json({ success: false, error: "Supplier wajib dipilih" }, { status: 400 });
      }

      const fakturs = await prisma.fakturBeli.findMany({
        where: {
          supplierId,
          statusBayar: { in: ["Belum", "Sebagian"] },
        },
        orderBy: [{ tanggal: "asc" }, { id: "asc" }],
        take: 200,
      });

      const data = [];
      for (const faktur of fakturs) {
        const paidAgg = await prisma.pelunasanHutangDetail.aggregate({
          _sum: { nominal: true },
          where: { fakturBeliId: faktur.id },
        });
        const total = toNumber(faktur.total);
        const paid = toNumber(paidAgg._sum.nominal ?? 0);
        const sisa = Math.max(0, Math.round((total - paid) * 100) / 100);
        if (sisa > 0) {
          data.push({
            id: faktur.id,
            nomor: faktur.nomor,
            tanggal: faktur.tanggal.toISOString(),
            total,
            paid,
            sisa,
          });
        }
      }

      return NextResponse.json({ success: true, data });
    }

    const rows = await prisma.pelunasanHutang.findMany({
      include: {
        supplier: { select: { nama: true } },
        kasBank: { select: { nama: true } },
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
        kasBank: row.kasBank.nama,
        total: toNumber(row.total),
      })),
    });
  } catch (error) {
    console.error("GET /api/keuangan/pelunasan-hutang error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

interface DetailInput {
  fakturBeliId: number;
  nominal: number;
}

export async function POST(request: NextRequest) {
  try {
    const user = getUser(request);
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_PELUNASAN_HUTANG)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const supplierId = Number(body?.supplierId);
    const kasBankId = Number(body?.kasBankId);
    const details = Array.isArray(body?.details) ? (body.details as DetailInput[]) : [];
    const biaya = Number(body?.biaya ?? 0);
    const pendapatan = Number(body?.pendapatan ?? 0);

    if (!Number.isInteger(supplierId) || supplierId <= 0) {
      return NextResponse.json({ success: false, error: "Supplier wajib dipilih" }, { status: 400 });
    }
    if (!Number.isInteger(kasBankId) || kasBankId <= 0) {
      return NextResponse.json({ success: false, error: "Kas/Bank wajib dipilih" }, { status: 400 });
    }
    if (details.length === 0) {
      return NextResponse.json({ success: false, error: "Detail pelunasan tidak boleh kosong" }, { status: 400 });
    }
    if (!Number.isFinite(biaya) || biaya < 0 || !Number.isFinite(pendapatan) || pendapatan < 0) {
      return NextResponse.json({ success: false, error: "Biaya/pendapatan tidak valid" }, { status: 400 });
    }

    await assertCurrentPeriodOpen();

    const nomor = await generateNomor("PHU", new Date());

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const normalizedRaw = details.map((d) => {
        const fakturBeliId = Number(d.fakturBeliId);
        const nominal = Number(d.nominal);
        if (!Number.isInteger(fakturBeliId) || fakturBeliId <= 0) throw new Error("Faktur beli tidak valid");
        if (!Number.isFinite(nominal) || nominal <= 0) throw new Error("Nominal pelunasan tidak valid");
        return { fakturBeliId, nominal };
      });

      const sumByFaktur = new Map<number, number>();
      for (const item of normalizedRaw) {
        sumByFaktur.set(item.fakturBeliId, (sumByFaktur.get(item.fakturBeliId) || 0) + item.nominal);
      }

      const fakturIds = [...sumByFaktur.keys()];
      const fakturs = await tx.fakturBeli.findMany({
        where: {
          id: { in: fakturIds },
          supplierId,
          statusBayar: { in: ["Belum", "Sebagian"] },
        },
      });
      if (fakturs.length !== fakturIds.length) {
        throw new Error("Ada faktur yang tidak valid atau tidak sesuai supplier");
      }

      for (const faktur of fakturs) {
        const paidAgg = await tx.pelunasanHutangDetail.aggregate({
          _sum: { nominal: true },
          where: { fakturBeliId: faktur.id },
        });
        const paid = toNumber(paidAgg._sum.nominal ?? 0);
        const total = toNumber(faktur.total);
        const requestNominal = sumByFaktur.get(faktur.id) || 0;
        const sisa = Math.max(0, total - paid);
        if (requestNominal > sisa + 0.0001) {
          throw new Error(`Nominal pelunasan melebihi sisa tagihan faktur ${faktur.nomor}`);
        }
      }

      const normalized = normalizedRaw.map((d) => ({ ...d, keterangan: null as string | null }));

      const subtotal = normalized.reduce((sum, d) => sum + d.nominal, 0);
      const total = subtotal + biaya - pendapatan;
      if (total < 0) throw new Error("Total pelunasan tidak valid");

      const created = await tx.pelunasanHutang.create({
        data: {
          nomor,
          tanggal: new Date(),
          supplierId,
          kasBankId,
          subtotal,
          biaya,
          pendapatan,
          total,
          lebihBayar: 0,
          keterangan: body?.keterangan ? String(body.keterangan).trim() : null,
          userId: user.id,
          details: { create: normalized },
        },
      });

      for (const detail of normalized) {
        const paidTotal = await tx.pelunasanHutangDetail.aggregate({
          _sum: { nominal: true },
          where: { fakturBeliId: detail.fakturBeliId },
        });
        const paid = toNumber(paidTotal._sum.nominal ?? 0);
        const faktur = await tx.fakturBeli.findUnique({ where: { id: detail.fakturBeliId } });
        if (!faktur) continue;
        const nominalFaktur = toNumber(faktur.total);
        const statusBayar = paid >= nominalFaktur ? "Lunas" : paid > 0 ? "Sebagian" : "Belum";
        await tx.fakturBeli.update({ where: { id: detail.fakturBeliId }, data: { statusBayar } });
      }

      return created;
    });

    return NextResponse.json({ success: true, id: result.id }, { status: 201 });
  } catch (error) {
    console.error("POST /api/keuangan/pelunasan-hutang error:", error);
    if (error instanceof Error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
