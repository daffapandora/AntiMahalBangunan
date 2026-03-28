import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken } from "@/lib/auth";
import { getAppSettings, saveAppSettings } from "@/lib/app-settings";

function isManagerRole(aksesLevel: string): boolean {
  return aksesLevel === "Manager";
}

export async function GET(request: NextRequest) {
  try {
    const accessToken = request.cookies.get("access_token")?.value;
    const user = accessToken ? verifyAccessToken(accessToken) : null;

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!isManagerRole(user.aksesLevel)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const settings = await getAppSettings();
    return NextResponse.json({ success: true, settings });
  } catch (error) {
    console.error("GET /api/admin/settings error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const accessToken = request.cookies.get("access_token")?.value;
    const user = accessToken ? verifyAccessToken(accessToken) : null;

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!isManagerRole(user.aksesLevel)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const saved = await saveAppSettings(body);
    return NextResponse.json({ success: true, settings: saved });
  } catch (error) {
    console.error("PUT /api/admin/settings error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
