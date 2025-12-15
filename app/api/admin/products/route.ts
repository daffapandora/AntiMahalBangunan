// app/api/admin/products/route.ts
// Admin API for product management

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyToken, isAdmin } from "@/lib/auth";
import { CreateProductPayload } from "@/lib/types";

// GET all products (with pagination and search)
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("auth-token")?.value;
    const user = token ? verifyToken(token) : null;

    if (!user || !isAdmin(user)) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get("q") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "20");
    const categoryId = searchParams.get("categoryId");

    const where = {
      ...(query && {
        name: { contains: query, mode: "insensitive" as const },
      }),
      ...(categoryId && { categoryId: parseInt(categoryId) }),
    };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: true,
          units: {
            where: { isActive: true },
          },
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { name: "asc" },
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: products,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error("Get products error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

// POST - Create new product
export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("auth-token")?.value;
    const user = token ? verifyToken(token) : null;

    if (!user || !isAdmin(user)) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const payload: CreateProductPayload = await request.json();

    // Validate required fields
    if (!payload.name || !payload.categoryId || !payload.baseUnit) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (!payload.units || payload.units.length === 0) {
      return NextResponse.json(
        { success: false, error: "At least one unit is required" },
        { status: 400 }
      );
    }

    // Create product with units in a transaction
    const product = await prisma.product.create({
      data: {
        name: payload.name,
        categoryId: payload.categoryId,
        description: payload.description,
        baseUnit: payload.baseUnit,
        stock: payload.stock || 0,
        minStock: payload.minStock || 5,
        supplierName: payload.supplierName,
        units: {
          create: payload.units.map((unit) => ({
            name: unit.name,
            conversionFactor: unit.conversionFactor,
            buyPrice: unit.buyPrice,
            sellPrice: unit.sellPrice,
            barcode: unit.barcode,
          })),
        },
      },
      include: {
        units: true,
        category: true,
      },
    });

    return NextResponse.json({ success: true, data: product });
  } catch (error) {
    console.error("Create product error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create product" },
      { status: 500 }
    );
  }
}
