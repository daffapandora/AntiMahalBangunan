import { JenisHarga } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAccessToken } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { createAuditLog, getClientIP } from "@/lib/audit";

function getUser(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value;
  return token ? verifyAccessToken(token) : null;
}

function makeKode(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 4).padEnd(2, "X");
  return `CUS-${cleaned}-${Date.now().toString().slice(-5)}`;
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
    if (!hasPermission(user.aksesLevel, PERMISSIONS.VIEW_MASTER)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
    const onlyActive = request.nextUrl.searchParams.get("active") !== "all";

    const data = await prisma.customer.findMany({
      where: {
        status: onlyActive ? true : undefined,
        OR: q
          ? [
              { kode: { contains: q, mode: "insensitive" } },
              { nama: { contains: q, mode: "insensitive" } },
              { noTelp1: { contains: q, mode: "insensitive" } },
            ]
          : undefined,
      },
      orderBy: [{ nama: "asc" }, { createdAt: "desc" }],
      take: 300,
    });

    return NextResponse.json({
      success: true,
      data: data.map((item) => ({ ...item, plafond: toNumber(item.plafond) })),
    });
  } catch (error) {
    console.error("GET /api/master/customer error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = getUser(request);
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_MASTER)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const nama = String(body?.nama ?? "").trim();
    const top = Number(body?.top ?? 0);
    const plafond = Number(body?.plafond ?? 0);
    const jenisHarga = String(body?.jenisHarga ?? "Normal") as JenisHarga;

    if (!nama) return NextResponse.json({ success: false, error: "Nama customer wajib diisi" }, { status: 400 });
    if (!Number.isInteger(top) || top < 0) {
      return NextResponse.json({ success: false, error: "TOP harus bilangan bulat >= 0" }, { status: 400 });
    }
    if (!Number.isFinite(plafond) || plafond < 0) {
      return NextResponse.json({ success: false, error: "Plafond tidak valid" }, { status: 400 });
    }
    if (!["Normal", "Khusus", "Grosir"].includes(jenisHarga)) {
      return NextResponse.json({ success: false, error: "Jenis harga tidak valid" }, { status: 400 });
    }

    const dup = await prisma.customer.findFirst({
      where: { nama: { equals: nama, mode: "insensitive" }, status: true },
      select: { id: true },
    });
    if (dup) return NextResponse.json({ success: false, error: "Customer sudah ada" }, { status: 400 });

    const created = await prisma.customer.create({
      data: {
        kode: makeKode(nama),
        nama,
        alamat: body?.alamat ? String(body.alamat).trim() : null,
        noTelp1: body?.noTelp1 ? String(body.noTelp1).trim() : null,
        noTelp2: body?.noTelp2 ? String(body.noTelp2).trim() : null,
        top,
        plafond,
        jenisHarga,
        keterangan: body?.keterangan ? String(body.keterangan).trim() : null,
        status: true,
        createdBy: user.id,
      },
    });

    await createAuditLog({
      userId: user.id,
      action: "CREATE",
      tableName: "customer",
      recordId: created.id,
      newData: { kode: created.kode, nama: created.nama, top: created.top, plafond: toNumber(created.plafond) },
      ipAddress: getClientIP(request.headers),
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/master/customer error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = getUser(request);
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_MASTER)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const id = Number(body?.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ success: false, error: "ID tidak valid" }, { status: 400 });
    }

    const current = await prisma.customer.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ success: false, error: "Customer tidak ditemukan" }, { status: 404 });

    const data = {
      nama: body?.nama !== undefined ? String(body.nama).trim() : undefined,
      alamat: body?.alamat !== undefined ? (String(body.alamat).trim() || null) : undefined,
      noTelp1: body?.noTelp1 !== undefined ? (String(body.noTelp1).trim() || null) : undefined,
      noTelp2: body?.noTelp2 !== undefined ? (String(body.noTelp2).trim() || null) : undefined,
      top: body?.top !== undefined ? Number(body.top) : undefined,
      plafond: body?.plafond !== undefined ? Number(body.plafond) : undefined,
      jenisHarga: body?.jenisHarga !== undefined ? (String(body.jenisHarga) as JenisHarga) : undefined,
      keterangan: body?.keterangan !== undefined ? (String(body.keterangan).trim() || null) : undefined,
      status: body?.status !== undefined ? Boolean(body.status) : undefined,
    };

    if (data.nama === "") return NextResponse.json({ success: false, error: "Nama customer wajib diisi" }, { status: 400 });

    const updated = await prisma.customer.update({ where: { id }, data });

    await createAuditLog({
      userId: user.id,
      action: "UPDATE",
      tableName: "customer",
      recordId: id,
      oldData: { nama: current.nama, top: current.top, plafond: toNumber(current.plafond), status: current.status },
      newData: { nama: updated.nama, top: updated.top, plafond: toNumber(updated.plafond), status: updated.status },
      ipAddress: getClientIP(request.headers),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PUT /api/master/customer error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
