// app/api/products/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyToken } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const token = request.cookies.get("auth-token")?.value;
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Not authenticated" },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { success: false, error: "Invalid token" },
        { status: 401 }
      );
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const isActive = searchParams.get("isActive") !== "false";

    // Build where clause
    const where: any = {
      isActive,
    };

    if (category && category !== "Semua") {
      where.category = {
        name: category,
      };
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { supplierCode: { contains: search, mode: "insensitive" } },
      ];
    }

    // Fetch products with related data
    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        units: {
          where: { isActive: true },
          orderBy: { conversionFactor: "asc" },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      success: true,
      products,
    });
  } catch (error) {
    console.error("Get products error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verify authentication and admin role
    const token = request.cookies.get("auth-token")?.value;
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Not authenticated" },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded || decoded.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      name,
      categoryId,
      description,
      baseUnit,
      stock,
      minStock,
      supplierName,
      supplierCode,
      units,
    } = body;

    // Validate required fields
    if (!name || !categoryId || !baseUnit) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Create product with units
    const product = await prisma.product.create({
      data: {
        name,
        categoryId: parseInt(categoryId),
        description,
        baseUnit,
        stock: parseFloat(stock) || 0,
        minStock: parseFloat(minStock) || 5,
        supplierName,
        supplierCode,
        units: {
          create: units?.map((unit: any) => ({
            name: unit.name,
            conversionFactor: parseFloat(unit.conversionFactor),
            buyPrice: parseFloat(unit.buyPrice),
            sellPrice: parseFloat(unit.sellPrice),
            barcode: unit.barcode,
          })) || [],
        },
      },
      include: {
        category: true,
        units: true,
      },
    });

    return NextResponse.json({
      success: true,
      product,
    });
  } catch (error) {
    console.error("Create product error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}