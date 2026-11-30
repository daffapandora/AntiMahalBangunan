import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAccessToken } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { createAuditLog, getClientIP } from "@/lib/audit";

function getUser(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value;
  return token ? verifyAccessToken(token) : null;
}

function currentPeriod(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = String(date.getFullYear());
  return `${year}${month}`;
}

export async function GET(request: NextRequest) {
  try {
    const user = getUser(request);
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_TUTUP_BUKU)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const rows = await prisma.periodeTutupBuku.findMany({
      include: { user: { select: { namaLogin: true } } },
      orderBy: { createdAt: "desc" },
      take: 60,
    });

    return NextResponse.json({
      success: true,
      data: rows.map((row) => ({
        id: row.id,
        periode: row.periode,
        tanggalTutup: row.tanggalTutup.toISOString(),
        status: row.status,
        user: row.user.namaLogin,
      })),
    });
  } catch (error) {
    console.error("GET /api/keuangan/tutup-buku error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = getUser(request);
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_TUTUP_BUKU)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const periode = body?.periode ? String(body.periode) : currentPeriod();

    if (!/^(20\d{2})(0[1-9]|1[0-2])$/.test(periode)) {
      return NextResponse.json({ success: false, error: "Format periode harus YYYYMM (contoh: 202401)" }, { status: 400 });
    }

    const existing = await prisma.periodeTutupBuku.findUnique({ where: { periode } });
    if (existing && existing.status === "Closed") {
      return NextResponse.json({ success: false, error: "Periode ini sudah ditutup" }, { status: 400 });
    }

    const saved = existing
      ? await prisma.periodeTutupBuku.update({
          where: { periode },
          data: { status: "Closed", tanggalTutup: new Date(), userId: user.id },
        })
      : await prisma.periodeTutupBuku.create({
          data: { periode, status: "Closed", tanggalTutup: new Date(), userId: user.id },
        });

    await createAuditLog({
      userId: user.id,
      action: existing ? "UPDATE" : "CREATE",
      tableName: "periode_tutup_buku",
      recordId: saved.id,
      newData: { periode, status: "Closed", action: "Tutup Buku" },
      ipAddress: getClientIP(request.headers),
    });

    return NextResponse.json({ success: true, id: saved.id });
  } catch (error) {
    console.error("POST /api/keuangan/tutup-buku error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
