import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAccessToken } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

function getAuthUser(request: NextRequest) {
  const accessToken = request.cookies.get("access_token")?.value;
  if (!accessToken) return null;
  return verifyAccessToken(accessToken);
}

export async function GET(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(user.aksesLevel, PERMISSIONS.VIEW_STOK)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const categories = await prisma.kategori.findMany({
      where: { status: true },
      select: {
        id: true,
        nama: true,
      },
      orderBy: { nama: "asc" },
    });

    return NextResponse.json({
      success: true,
      categories: categories.map((c) => ({ id: c.id, name: c.nama })),
    });
  } catch (error) {
    console.error("GET /api/categories error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = getAuthUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_MASTER)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const name = String(body?.name ?? "").trim();
    if (!name) {
      return NextResponse.json({ success: false, error: "Name is required" }, { status: 400 });
    }

    const kode = String(body?.kode ?? `CAT${Date.now().toString().slice(-6)}`);

    const created = await prisma.kategori.create({
      data: {
        kode,
        nama: name,
        status: true,
        createdBy: user.id,
      },
      select: { id: true, nama: true },
    });

    return NextResponse.json({ success: true, category: { id: created.id, name: created.nama } });
  } catch (error) {
    console.error("POST /api/categories error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
