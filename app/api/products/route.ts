import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// GET all products
export async function GET() {
  try {
    const products = await prisma.product.findMany({
      include: {
        category: true,
        units: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(products);
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

// POST create new product
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      name,
      categoryId,
      baseUnit,
      stock,
      minStock,
      supplierName,
      supplierCode,
      description,
      units, // Array of units with prices
    } = body;

    // Validate required fields
    if (!name || !categoryId || !baseUnit) {
      return NextResponse.json(
        { error: "Missing required fields: name, categoryId, baseUnit" },
        { status: 400 }
      );
    }

    // Create product with units
    const product = await prisma.product.create({
      data: {
        name,
        categoryId: parseInt(categoryId),
        baseUnit,
        stock: parseFloat(stock) || 0,
        minStock: parseFloat(minStock) || 5,
        supplierName: supplierName || null,
        supplierCode: supplierCode || null,
        description: description || null,
        units: units && units.length > 0 ? {
          create: units.map((unit: any) => ({
            name: unit.unit,
            conversionFactor: parseFloat(unit.conversionFactor) || 1,
            buyPrice: parseFloat(unit.buyPrice) || 0,
            sellPrice: parseFloat(unit.sellPrice) || 0,
          })),
        } : undefined,
      },
      include: {
        category: true,
        units: true,
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("Error creating product:", error);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
