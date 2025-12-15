// app/api/pos/checkout/route.ts
// Checkout endpoint with atomic transaction handling

import { NextRequest, NextResponse } from "next/server";
import { processCheckout } from "@/lib/pos-logic";
import { CheckoutPayload } from "@/lib/types";
import { verifyToken } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const token = request.cookies.get("auth-token")?.value;
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const user = verifyToken(token);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Invalid token" },
        { status: 401 }
      );
    }

    // Parse checkout data
    const payload: CheckoutPayload = await request.json();

    // Add cashier ID from session
    payload.cashierId = user.id;

    // Validate payload
    if (!payload.items || payload.items.length === 0) {
      return NextResponse.json(
        { success: false, error: "Cart is empty" },
        { status: 400 }
      );
    }

    if (payload.cash < payload.total) {
      return NextResponse.json(
        { success: false, error: "Insufficient cash payment" },
        { status: 400 }
      );
    }

    // Process checkout (atomic transaction)
    const result = await processCheckout(payload);

    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json(
      { success: false, error: "Checkout failed" },
      { status: 500 }
    );
  }
}
