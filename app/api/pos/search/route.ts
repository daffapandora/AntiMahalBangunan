// app/api/pos/search/route.ts
// Search products for POS (by name or barcode)

import { NextRequest, NextResponse } from "next/server";
import { searchProductsForPOS } from "@/lib/pos-logic";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get("q") || "";

    if (query.length < 2) {
      return NextResponse.json({ success: true, data: [] });
    }

    const products = await searchProductsForPOS(query);

    return NextResponse.json({ success: true, data: products });
  } catch (error) {
    console.error("Product search error:", error);
    return NextResponse.json(
      { success: false, error: "Search failed" },
      { status: 500 }
    );
  }
}
