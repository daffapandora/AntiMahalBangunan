// app/api/auth/me/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken, refreshAccessToken } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    // Try access token first
    const accessToken = request.cookies.get("access_token")?.value;

    if (accessToken) {
      const user = verifyAccessToken(accessToken);
      if (user) {
        // Fetch fresh user data from DB
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: {
            id: true,
            loginId: true,
            namaLogin: true,
            aksesLevel: true,
            status: true,
          },
        });

        if (dbUser && dbUser.status) {
          return NextResponse.json({
            success: true,
            user: {
              id: dbUser.id,
              loginId: dbUser.loginId,
              namaLogin: dbUser.namaLogin,
              aksesLevel: dbUser.aksesLevel,
            },
          });
        }
      }
    }

    // Try refresh token
    const refreshToken = request.cookies.get("refresh_token")?.value;
    if (refreshToken) {
      const result = await refreshAccessToken(refreshToken);
      if (result) {
        const response = NextResponse.json({
          success: true,
          user: result.user,
          accessToken: result.accessToken,
        });

        response.cookies.set("access_token", result.accessToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 15 * 60,
          path: "/",
        });

        return response;
      }
    }

    return NextResponse.json(
      { success: false, error: "Tidak terautentikasi." },
      { status: 401 }
    );
  } catch (error) {
    console.error("Auth check error:", error);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan sistem." },
      { status: 500 }
    );
  }
}