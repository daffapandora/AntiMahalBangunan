// app/api/auth/login/route.ts
import { NextRequest, NextResponse } from "next/server";
import { authenticateUser } from "@/lib/auth";
import { getClientIP } from "@/lib/audit";
import { checkRateLimit, recordFailedAttempt, resetRateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { loginId, password } = body;
    const ipAddress = getClientIP(request.headers);

    if (!loginId || !password) {
      return NextResponse.json(
        { success: false, error: "Login ID dan password harus diisi." },
        { status: 400 }
      );
    }

    const rateLimit = checkRateLimit(ipAddress);
    if (!rateLimit.allowed) {
      const retryAfter = rateLimit.retryAfterSeconds ?? 60;
      const retryAfterMinutes = Math.ceil(retryAfter / 60);
      return NextResponse.json(
        {
          success: false,
          error: `Terlalu banyak percobaan login. Coba lagi dalam ${retryAfterMinutes} menit.`,
          retryAfterSeconds: retryAfter,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
          },
        }
      );
    }

    const result = await authenticateUser(loginId, password, ipAddress);

    if (!result.success) {
      const failed = recordFailedAttempt(ipAddress);
      if (failed.locked) {
        const retryAfter = failed.retryAfterSeconds ?? 60;
        const retryAfterMinutes = Math.ceil(retryAfter / 60);
        return NextResponse.json(
          {
            success: false,
            error: `Terlalu banyak percobaan login. Coba lagi dalam ${retryAfterMinutes} menit.`,
            retryAfterSeconds: retryAfter,
          },
          {
            status: 429,
            headers: {
              "Retry-After": String(retryAfter),
            },
          }
        );
      }

      return NextResponse.json(
        {
          success: false,
          error: result.error,
          remainingAttempts: failed.remaining,
        },
        { status: 401 }
      );
    }

    // Set access token in response + refresh token as httpOnly cookie
    const response = NextResponse.json({
      success: true,
      user: result.user,
      accessToken: result.accessToken,
    });

    resetRateLimit(ipAddress);

    // Set refresh token as httpOnly cookie
    response.cookies.set("refresh_token", result.refreshToken!, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: "/",
    });

    // Also set access token as cookie for middleware
    response.cookies.set("access_token", result.accessToken!, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60, // 24 hours
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan sistem." },
      { status: 500 }
    );
  }
}
