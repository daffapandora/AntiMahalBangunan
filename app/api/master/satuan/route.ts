import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAccessToken } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { createAuditLog, getClientIP } from "@/lib/audit";

function getAuthUser(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value;
  if (!token) return null;
  return verifyAccessToken(token);
}

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  if (value && typeof value === "object" && "toString" in value) {
    return Number((value as { toString(): string }).toString());
  }
  return 0;
}

function makeKode(baseName: string): string {
  const cleaned = baseName
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 4)
    .padEnd(2, "X");

  return `SAT-${cleaned}-${Date.now().toString().slice(-5)}`;
}

function isAllowedView(request: NextRequest): boolean {
  const user = getAuthUser(request);
  if (!user) return false;
  return hasPermission(user.aksesLevel, PERMISSIONS.VIEW_MASTER);
}

function isAllowedManage(request: NextRequest): boolean {
  const user = getAuthUser(request);
  if (!user) return false;
  return hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_MASTER);
}

export async function GET(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!isAllowedView(request)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
    const onlyActive = request.nextUrl.searchParams.get("active") !== "all";

    const data = await prisma.satuan.findMany({
      where: {
        status: onlyActive ? true : undefined,
        OR: q
          ? [
              { kode: { contains: q, mode: "insensitive" } },
              { nama: { contains: q, mode: "insensitive" } },
            ]
          : undefined,
      },
      orderBy: [{ nama: "asc" }, { createdAt: "desc" }],
      take: 300,
    });

    return NextResponse.json({
      success: true,
      data: data.map((item) => ({
        id: item.id,
        kode: item.kode,
        nama: item.nama,
        konversi: toNumber(item.konversi),
        keterangan: item.keterangan,
        status: item.status,
        createdAt: item.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/master/satuan error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!isAllowedManage(request)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const nama = String(body?.nama ?? "").trim();
    const konversiRaw = Number(body?.konversi ?? 1);
    const keterangan = String(body?.keterangan ?? "").trim() || null;

    if (!nama) {
      return NextResponse.json({ success: false, error: "Nama satuan wajib diisi" }, { status: 400 });
    }
    if (!Number.isFinite(konversiRaw) || konversiRaw <= 0) {
      return NextResponse.json({ success: false, error: "Konversi harus lebih dari 0" }, { status: 400 });
    }

    const existing = await prisma.satuan.findFirst({
      where: { nama: { equals: nama, mode: "insensitive" } },
      select: { id: true, status: true },
    });

    if (existing && existing.status) {
      return NextResponse.json({ success: false, error: "Nama satuan sudah digunakan" }, { status: 400 });
    }

    const created = await prisma.satuan.create({
      data: {
        kode: makeKode(nama),
        nama,
        konversi: konversiRaw,
        keterangan,
        status: true,
        createdBy: user.id,
      },
    });

    await createAuditLog({
      userId: user.id,
      action: "CREATE",
      tableName: "satuan",
      recordId: created.id,
      newData: {
        kode: created.kode,
        nama: created.nama,
        konversi: toNumber(created.konversi),
      },
      ipAddress: getClientIP(request.headers),
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/master/satuan error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!isAllowedManage(request)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const id = Number(body?.id);
    const nama = body?.nama !== undefined ? String(body.nama).trim() : undefined;
    const keterangan = body?.keterangan !== undefined ? String(body.keterangan).trim() || null : undefined;
    const status = body?.status !== undefined ? Boolean(body.status) : undefined;
    const konversi = body?.konversi !== undefined ? Number(body.konversi) : undefined;

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ success: false, error: "ID tidak valid" }, { status: 400 });
    }

    const current = await prisma.satuan.findUnique({ where: { id } });
    if (!current) {
      return NextResponse.json({ success: false, error: "Data satuan tidak ditemukan" }, { status: 404 });
    }

    if (nama === "") {
      return NextResponse.json({ success: false, error: "Nama satuan wajib diisi" }, { status: 400 });
    }

    if (konversi !== undefined && (!Number.isFinite(konversi) || konversi <= 0)) {
      return NextResponse.json({ success: false, error: "Konversi harus lebih dari 0" }, { status: 400 });
    }

    if (nama && nama.toLowerCase() !== current.nama.toLowerCase()) {
      const duplicate = await prisma.satuan.findFirst({
        where: {
          id: { not: id },
          nama: { equals: nama, mode: "insensitive" },
        },
      });
      if (duplicate) {
        return NextResponse.json({ success: false, error: "Nama satuan sudah digunakan" }, { status: 400 });
      }
    }

    const updated = await prisma.satuan.update({
      where: { id },
      data: {
        nama,
        konversi,
        keterangan,
        status,
      },
    });

    await createAuditLog({
      userId: user.id,
      action: "UPDATE",
      tableName: "satuan",
      recordId: id,
      oldData: {
        nama: current.nama,
        konversi: toNumber(current.konversi),
        status: current.status,
      },
      newData: {
        nama: updated.nama,
        konversi: toNumber(updated.konversi),
        status: updated.status,
      },
      ipAddress: getClientIP(request.headers),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PUT /api/master/satuan error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!isAllowedManage(request)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const id = Number(request.nextUrl.searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ success: false, error: "ID tidak valid" }, { status: 400 });
    }

    const used = await prisma.barang.count({ where: { satuanId: id } });
    if (used > 0) {
      return NextResponse.json(
        { success: false, error: "Satuan sedang dipakai oleh data barang dan tidak bisa dinonaktifkan" },
        { status: 400 }
      );
    }

    await prisma.satuan.update({ where: { id }, data: { status: false } });

    await createAuditLog({
      userId: user.id,
      action: "DELETE",
      tableName: "satuan",
      recordId: id,
      ipAddress: getClientIP(request.headers),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/master/satuan error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
