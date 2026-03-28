// app/api/auth/logout/route.ts
import { NextRequest, NextResponse } from "next/server";
import { revokeRefreshToken, verifyAccessToken } from "@/lib/auth";
import { createAuditLog, getClientIP } from "@/lib/audit";

export async function POST(request: NextRequest) {
  try {
    const accessToken = request.cookies.get("access_token")?.value;
    const refreshToken = request.cookies.get("refresh_token")?.value;

    // Log the logout
    if (accessToken) {
      const user = verifyAccessToken(accessToken);
      if (user) {
        await createAuditLog({
          userId: user.id,
          action: "LOGOUT",
          tableName: "users",
          recordId: user.id.toString(),
          newData: { event: "LOGOUT" },
          ipAddress: getClientIP(request.headers),
        });
      }
    }

    // Revoke refresh token
    if (refreshToken) {
      await revokeRefreshToken(refreshToken);
    }

    const response = NextResponse.json({ success: true, message: "Berhasil logout." });
    response.cookies.delete("access_token");
    response.cookies.delete("refresh_token");

    return response;
  } catch (error) {
    console.error("Logout error:", error);
    // Still clear cookies even on error
    const response = NextResponse.json({ success: true });
    response.cookies.delete("access_token");
    response.cookies.delete("refresh_token");
    return response;
  }
}