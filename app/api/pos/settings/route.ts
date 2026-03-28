import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken } from "@/lib/auth";
import { getAppSettings } from "@/lib/app-settings";

export async function GET(request: NextRequest) {
  try {
    const accessToken = request.cookies.get("access_token")?.value;
    const user = accessToken ? verifyAccessToken(accessToken) : null;

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const settings = await getAppSettings();
    return NextResponse.json({
      success: true,
      storeInfo: {
        name: settings.storeName,
        address: settings.storeAddress,
        phone: settings.storePhone,
        email: settings.storeEmail,
        taxRate: settings.taxRate,
        showLogo: settings.showLogo,
        showTax: settings.showTax,
      },
    });
  } catch (error) {
    console.error("GET /api/pos/settings error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
