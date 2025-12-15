import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// GET single product
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const product = await prisma.product.findUnique({
      where: { id: params.id },
      include: {
        category: true,
        units: true,
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error("Error fetching product:", error);
    return NextResponse.json(
      { error: "Failed to fetch product" },
      { status: 500 }
    );
  }
}

// PUT update product
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    console.log("=== UPDATE PRODUCT REQUEST ===");
    console.log("Product ID:", params.id);
    
    // Parse request body
    let body;
    try {
      body = await request.json();
      console.log("Request body:", JSON.stringify(body, null, 2));
    } catch (parseError) {
      console.error("Failed to parse request body:", parseError);
      return NextResponse.json(
        { 
          error: "Invalid request body", 
          details: "Request body must be valid JSON",
          type: "ParseError"
        },
        { status: 400 }
      );
    }
    
    const {
      name,
      categoryId,
      baseUnit,
      stock,
      minStock,
      supplierName,
      supplierCode,
      description,
    } = body;

    // Validate required fields
    if (!name || !baseUnit) {
      return NextResponse.json(
        { 
          error: "Validation failed", 
          details: "Name and baseUnit are required",
          type: "ValidationError"
        },
        { status: 400 }
      );
    }

    // Verify product exists first
    const existingProduct = await prisma.product.findUnique({
      where: { id: params.id },
    });

    if (!existingProduct) {
      console.error("Product not found:", params.id);
      return NextResponse.json(
        { error: "Product not found", details: `No product with ID: ${params.id}` },
        { status: 404 }
      );
    }

    console.log("Existing product found:", existingProduct.name);

    // Build update data object, only include fields that are provided
    const updateData: any = {};
    
    if (name !== undefined && name !== null && name !== "") {
      updateData.name = name.trim();
    }
    if (baseUnit !== undefined && baseUnit !== null && baseUnit !== "") {
      updateData.baseUnit = baseUnit.trim();
    }
    if (stock !== undefined && stock !== null) {
      const stockNum = parseFloat(stock.toString());
      if (isNaN(stockNum)) {
        return NextResponse.json(
          { error: "Invalid stock value", details: "Stock must be a number", type: "ValidationError" },
          { status: 400 }
        );
      }
      updateData.stock = stockNum;
    }
    if (minStock !== undefined && minStock !== null) {
      const minStockNum = parseFloat(minStock.toString());
      if (isNaN(minStockNum)) {
        return NextResponse.json(
          { error: "Invalid minStock value", details: "MinStock must be a number", type: "ValidationError" },
          { status: 400 }
        );
      }
      updateData.minStock = minStockNum;
    }
    if (supplierName !== undefined) updateData.supplierName = supplierName || null;
    if (supplierCode !== undefined) updateData.supplierCode = supplierCode || null;
    if (description !== undefined) updateData.description = description || null;
    if (categoryId !== undefined && categoryId !== null && categoryId !== "") {
      const catId = parseInt(categoryId.toString());
      if (isNaN(catId)) {
        return NextResponse.json(
          { error: "Invalid categoryId", details: "CategoryId must be a number", type: "ValidationError" },
          { status: 400 }
        );
      }
      updateData.categoryId = catId;
    }

    console.log("Update data prepared:", JSON.stringify(updateData, null, 2));

    const product = await prisma.product.update({
      where: { id: params.id },
      data: updateData,
      include: {
        category: true,
        units: true,
      },
    });

    console.log("✅ Product updated successfully:", product.id, product.name);
    return NextResponse.json(product);
  } catch (error: any) {
    console.error("=== UPDATE PRODUCT ERROR ===");
    console.error("Error type:", error.constructor?.name || typeof error);
    console.error("Error message:", error.message || String(error));
    console.error("Error stack:", error.stack);
    
    // Check for Prisma-specific errors
    if (error.code === 'P2025') {
      return NextResponse.json(
        { 
          error: "Product not found", 
          details: "The product you're trying to update doesn't exist",
          type: "NotFoundError"
        },
        { status: 404 }
      );
    }
    
    if (error.code === 'P2002') {
      return NextResponse.json(
        { 
          error: "Duplicate entry", 
          details: "A product with this information already exists",
          type: "DuplicateError"
        },
        { status: 409 }
      );
    }
    
    return NextResponse.json(
      { 
        error: "Failed to update product", 
        details: error.message || String(error),
        type: error.constructor?.name || "UnknownError",
        code: error.code || "UNKNOWN"
      },
      { status: 500 }
    );
  }
}

// DELETE product
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    await prisma.product.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("Error deleting product:", error);
    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 }
    );
  }
}
