// app/api/admin/users/route.ts
// User management CRUD (Manager only)

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAccessToken, hashPassword } from "@/lib/auth";
import { createAuditLog, getClientIP } from "@/lib/audit";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

function getUser(request: NextRequest) {
    const token = request.cookies.get("access_token")?.value;
    if (!token) return null;
    return verifyAccessToken(token);
}

// GET: List all users
export async function GET(request: NextRequest) {
    try {
        const currentUser = getUser(request);
        if (!currentUser || !hasPermission(currentUser.aksesLevel, PERMISSIONS.MANAGE_USERS)) {
            return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
        }

        const users = await prisma.user.findMany({
            select: {
                id: true,
                loginId: true,
                namaLogin: true,
                aksesLevel: true,
                status: true,
                createdAt: true,
            },
            orderBy: { createdAt: "desc" },
        });

        return NextResponse.json({ success: true, data: users });
    } catch (error) {
        console.error("Users GET error:", error);
        return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
    }
}

// POST: Create new user
export async function POST(request: NextRequest) {
    try {
        const currentUser = getUser(request);
        if (!currentUser || !hasPermission(currentUser.aksesLevel, PERMISSIONS.MANAGE_USERS)) {
            return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
        }

        const body = await request.json();
        const { loginId, namaLogin, password, aksesLevel } = body;

        if (!loginId || !namaLogin || !password || !aksesLevel) {
            return NextResponse.json(
                { success: false, error: "Semua field wajib diisi." },
                { status: 400 }
            );
        }

        // Check duplicate loginId
        const existing = await prisma.user.findUnique({ where: { loginId } });
        if (existing) {
            return NextResponse.json(
                { success: false, error: "Login ID sudah digunakan." },
                { status: 400 }
            );
        }

        const passwordHash = await hashPassword(password);
        const user = await prisma.user.create({
            data: { loginId, namaLogin, passwordHash, aksesLevel, status: true },
            select: { id: true, loginId: true, namaLogin: true, aksesLevel: true, status: true },
        });

        await createAuditLog({
            userId: currentUser.id,
            action: "CREATE",
            tableName: "users",
            recordId: user.id.toString(),
            newData: { loginId, namaLogin, aksesLevel },
            ipAddress: getClientIP(request.headers),
        });

        return NextResponse.json({ success: true, data: user }, { status: 201 });
    } catch (error) {
        console.error("Users POST error:", error);
        return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
    }
}

// PUT: Update user
export async function PUT(request: NextRequest) {
    try {
        const currentUser = getUser(request);
        if (!currentUser || !hasPermission(currentUser.aksesLevel, PERMISSIONS.MANAGE_USERS)) {
            return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
        }

        const body = await request.json();
        const { id, namaLogin, aksesLevel, password, status } = body;

        if (!id) {
            return NextResponse.json({ success: false, error: "ID wajib." }, { status: 400 });
        }

        const existing = await prisma.user.findUnique({ where: { id } });
        if (!existing) {
            return NextResponse.json({ success: false, error: "User tidak ditemukan." }, { status: 404 });
        }

        const updateData: Record<string, unknown> = {};
        if (namaLogin !== undefined) updateData.namaLogin = namaLogin;
        if (aksesLevel !== undefined) updateData.aksesLevel = aksesLevel;
        if (status !== undefined) updateData.status = status;
        if (password) updateData.passwordHash = await hashPassword(password);

        const user = await prisma.user.update({
            where: { id },
            data: updateData,
            select: { id: true, loginId: true, namaLogin: true, aksesLevel: true, status: true },
        });

        await createAuditLog({
            userId: currentUser.id,
            action: "UPDATE",
            tableName: "users",
            recordId: id.toString(),
            oldData: { namaLogin: existing.namaLogin, aksesLevel: existing.aksesLevel, status: existing.status },
            newData: updateData,
            ipAddress: getClientIP(request.headers),
        });

        return NextResponse.json({ success: true, data: user });
    } catch (error) {
        console.error("Users PUT error:", error);
        return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
    }
}

// DELETE: Deactivate user (soft delete)
export async function DELETE(request: NextRequest) {
    try {
        const currentUser = getUser(request);
        if (!currentUser || !hasPermission(currentUser.aksesLevel, PERMISSIONS.MANAGE_USERS)) {
            return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
        }

        const { searchParams } = new URL(request.url);
        const id = parseInt(searchParams.get("id") || "0");

        if (!id) {
            return NextResponse.json({ success: false, error: "ID wajib." }, { status: 400 });
        }

        if (id === currentUser.id) {
            return NextResponse.json(
                { success: false, error: "Tidak bisa menghapus akun sendiri." },
                { status: 400 }
            );
        }

        await prisma.user.update({
            where: { id },
            data: { status: false },
        });

        await createAuditLog({
            userId: currentUser.id,
            action: "DELETE",
            tableName: "users",
            recordId: id.toString(),
            ipAddress: getClientIP(request.headers),
        });

        return NextResponse.json({ success: true, message: "User dinonaktifkan." });
    } catch (error) {
        console.error("Users DELETE error:", error);
        return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
    }
}
