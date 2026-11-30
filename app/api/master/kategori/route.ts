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

function makeKode(baseName: string): string {
  const cleaned = baseName
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 4)
    .padEnd(2, "X");

  return `KAT-${cleaned}-${Date.now().toString().slice(-5)}`;
}

function canView(request: NextRequest): boolean {
  const user = getAuthUser(request);
  if (!user) return false;
  return hasPermission(user.aksesLevel, PERMISSIONS.VIEW_MASTER);
}

function canManage(request: NextRequest): boolean {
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
    if (!canView(request)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
    const onlyActive = request.nextUrl.searchParams.get("active") !== "all";

    const data = await prisma.kategori.findMany({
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
        keterangan: item.keterangan,
        status: item.status,
        createdAt: item.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/master/kategori error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!canManage(request)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const nama = String(body?.nama ?? "").trim();
    const keterangan = String(body?.keterangan ?? "").trim() || null;

    if (!nama) {
      return NextResponse.json({ success: false, error: "Nama kategori wajib diisi" }, { status: 400 });
    }

    const duplicate = await prisma.kategori.findFirst({
      where: { nama: { equals: nama, mode: "insensitive" }, status: true },
      select: { id: true },
    });
    if (duplicate) {
      return NextResponse.json({ success: false, error: "Nama kategori sudah digunakan" }, { status: 400 });
    }

    const created = await prisma.kategori.create({
      data: {
        kode: makeKode(nama),
        nama,
        keterangan,
        status: true,
        createdBy: user.id,
      },
    });

    await createAuditLog({
      userId: user.id,
      action: "CREATE",
      tableName: "kategori",
      recordId: created.id,
      newData: { kode: created.kode, nama: created.nama },
      ipAddress: getClientIP(request.headers),
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/master/kategori error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!canManage(request)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const id = Number(body?.id);
    const nama = body?.nama !== undefined ? String(body.nama).trim() : undefined;
    const keterangan = body?.keterangan !== undefined ? String(body.keterangan).trim() || null : undefined;
    const status = body?.status !== undefined ? Boolean(body.status) : undefined;

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ success: false, error: "ID tidak valid" }, { status: 400 });
    }

    const current = await prisma.kategori.findUnique({ where: { id } });
    if (!current) {
      return NextResponse.json({ success: false, error: "Data kategori tidak ditemukan" }, { status: 404 });
    }

    if (nama === "") {
      return NextResponse.json({ success: false, error: "Nama kategori wajib diisi" }, { status: 400 });
    }

    if (nama && nama.toLowerCase() !== current.nama.toLowerCase()) {
      const duplicate = await prisma.kategori.findFirst({
        where: {
          id: { not: id },
          nama: { equals: nama, mode: "insensitive" },
          status: true,
        },
      });
      if (duplicate) {
        return NextResponse.json({ success: false, error: "Nama kategori sudah digunakan" }, { status: 400 });
      }
    }

    const updated = await prisma.kategori.update({
      where: { id },
      data: { nama, keterangan, status },
    });

    await createAuditLog({
      userId: user.id,
      action: "UPDATE",
      tableName: "kategori",
      recordId: updated.id,
      oldData: { nama: current.nama, status: current.status },
      newData: { nama: updated.nama, status: updated.status },
      ipAddress: getClientIP(request.headers),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PUT /api/master/kategori error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!canManage(request)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const id = Number(request.nextUrl.searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ success: false, error: "ID tidak valid" }, { status: 400 });
    }

    const used = await prisma.barang.count({ where: { kategoriId: id } });
    if (used > 0) {
      return NextResponse.json(
        { success: false, error: "Kategori sedang dipakai oleh data barang dan tidak bisa dinonaktifkan" },
        { status: 400 }
      );
    }

    await prisma.kategori.update({ where: { id }, data: { status: false } });

    await createAuditLog({
      userId: user.id,
      action: "DELETE",
      tableName: "kategori",
      recordId: id,
      ipAddress: getClientIP(request.headers),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/master/kategori error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
