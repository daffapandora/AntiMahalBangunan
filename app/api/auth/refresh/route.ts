// app/api/auth/refresh/route.ts
import { NextRequest, NextResponse } from "next/server";
import { refreshAccessToken } from "@/lib/auth";

export async function POST(request: NextRequest) {
    try {
        const refreshToken = request.cookies.get("refresh_token")?.value;

        if (!refreshToken) {
            return NextResponse.json(
                { success: false, error: "Refresh token tidak ditemukan." },
                { status: 401 }
            );
        }

        const result = await refreshAccessToken(refreshToken);

        if (!result) {
            const response = NextResponse.json(
                { success: false, error: "Refresh token tidak valid atau expired." },
                { status: 401 }
            );
            response.cookies.delete("refresh_token");
            response.cookies.delete("access_token");
            return response;
        }

        const response = NextResponse.json({
            success: true,
            user: result.user,
            accessToken: result.accessToken,
        });

        // Update access token cookie
        response.cookies.set("access_token", result.accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 24 * 60 * 60, // 24 hours
            path: "/",
        });

        return response;
    } catch (error) {
        console.error("Refresh error:", error);
        return NextResponse.json(
            { success: false, error: "Terjadi kesalahan sistem." },
            { status: 500 }
        );
    }
}
