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
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_MUTASI_DANA)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const rows = await prisma.mutasiDana.findMany({
      include: {
        dariKas: { select: { nama: true } },
        keKas: { select: { nama: true } },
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
        dariKas: row.dariKas.nama,
        keKas: row.keKas.nama,
        nominal: toNumber(row.nominal),
        biayaTransfer: toNumber(row.biayaTransfer),
      })),
    });
  } catch (error) {
    console.error("GET /api/keuangan/mutasi-dana error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = getUser(request);
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_MUTASI_DANA)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const dariKasId = Number(body?.dariKasId);
    const keKasId = Number(body?.keKasId);
    const nominal = Number(body?.nominal);
    const biayaTransfer = Number(body?.biayaTransfer ?? 0);

    if (!Number.isInteger(dariKasId) || dariKasId <= 0 || !Number.isInteger(keKasId) || keKasId <= 0) {
      return NextResponse.json({ success: false, error: "Kas asal dan tujuan wajib dipilih" }, { status: 400 });
    }
    if (dariKasId === keKasId) {
      return NextResponse.json({ success: false, error: "Kas asal dan tujuan harus berbeda" }, { status: 400 });
    }
    if (!Number.isFinite(nominal) || nominal <= 0) {
      return NextResponse.json({ success: false, error: "Nominal harus lebih dari 0" }, { status: 400 });
    }

    await assertCurrentPeriodOpen();

    const nomor = await generateNomor("MD", new Date());

    const created = await prisma.mutasiDana.create({
      data: {
        nomor,
        tanggal: new Date(),
        dariKasId,
        keKasId,
        nominal,
        biayaTransfer,
        keterangan: body?.keterangan ? String(body.keterangan).trim() : null,
        userId: user.id,
      },
    });

    return NextResponse.json({ success: true, id: created.id }, { status: 201 });
  } catch (error) {
    console.error("POST /api/keuangan/mutasi-dana error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
