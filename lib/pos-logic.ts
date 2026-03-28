// lib/pos-logic.ts
// POS Business Logic with Atomic Transaction Handling
// CRITICAL: Prevents race conditions during concurrent checkouts

import { prisma } from "./db";
import { CartItem, CheckoutPayload, CheckoutResponse } from "./types";

// ============================================
// CART CALCULATIONS
// ============================================

export function calculateCartTotal(items: CartItem[]): {
  subtotal: number;
  discount: number;
  total: number;
} {
  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
  const discount = 0; // Can implement discount logic here
  const total = subtotal - discount;

  return { subtotal, discount, total };
}

export function calculateItemSubtotal(quantity: number, price: number): number {
  return quantity * price;
}

// ============================================
// STOCK VALIDATION
// ============================================

/**
 * Validates if sufficient stock exists for a cart item
 * @param productId - Product UUID
 * @param requestedQuantity - Quantity in BASE UNITS
 * @returns Object with isValid flag and available stock
 */
export async function validateStock(
  productId: string,
  requestedQuantity: number
): Promise<{
  isValid: boolean;
  availableStock: number;
}> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { stock: true },
  });

  if (!product) {
    return { isValid: false, availableStock: 0 };
  }

  return {
    isValid: product.stock >= requestedQuantity,
    availableStock: product.stock,
  };
}

/**
 * Batch validate stock for multiple items
 * OPTIMIZED: Uses single findMany query instead of N queries
 */
export async function validateCartStock(items: CheckoutPayload["items"]): Promise<{
  isValid: boolean;
  insufficientStock: { productId: string; productName: string; requested: number; available: number }[];
}> {
  // Batch query - O(1) instead of O(n)
  const productIds = items.map(item => item.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, name: true, stock: true },
  });

  // Create lookup map for O(1) access
  const productMap = new Map(products.map(p => [p.id, p]));

  const insufficientStock: { productId: string; productName: string; requested: number; available: number }[] = [];

  for (const item of items) {
    const product = productMap.get(item.productId);
    const requiredStock = item.quantity * item.conversionFactor;

    if (!product) {
      insufficientStock.push({
        productId: item.productId,
        productName: "Unknown Product",
        requested: requiredStock,
        available: 0,
      });
      continue;
    }

    if (product.stock < requiredStock) {
      insufficientStock.push({
        productId: item.productId,
        productName: product.name,
        requested: requiredStock,
        available: product.stock,
      });
    }
  }

  return {
    isValid: insufficientStock.length === 0,
    insufficientStock,
  };
}

// ============================================
// INVOICE NUMBER GENERATION
// ============================================

/**
 * Generates unique invoice number with format: INV-YYYYMMDD-XXX
 * Example: INV-20231215-001
 */
export async function generateInvoiceNumber(): Promise<string> {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, ""); // YYYYMMDD

  // Create separate Date objects for start and end of day
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  const todayCount = await prisma.transaction.count({
    where: {
      createdAt: {
        gte: startOfDay,
        lte: endOfDay,
      },
    },
  });

  // Add random suffix to prevent race condition collisions
  const randomSuffix = Math.floor(Math.random() * 1000).toString().padStart(3, "0");
  const sequence = String(todayCount + 1).padStart(3, "0");
  return `INV-${dateStr}-${sequence}-${randomSuffix}`;
}

// ============================================
// ATOMIC CHECKOUT OPERATION
// ============================================

/**
 * CRITICAL FUNCTION: Performs atomic checkout with stock deduction
 * Uses Prisma transaction to ensure data consistency
 * 
 * BUSINESS LOGIC:
 * 1. Validate all items have sufficient stock
 * 2. Create transaction record
 * 3. Create transaction items
 * 4. Deduct stock from products (in BASE UNITS)
 * 5. Create stock history for audit trail
 * 
 * RACE CONDITION PREVENTION:
 * - Uses $transaction to make all operations atomic
 * - If ANY step fails, ALL changes are rolled back
 * - Stock is locked during transaction to prevent concurrent modifications
 * 
 * @param payload - Checkout data including items, totals, and payment
 * @returns CheckoutResponse with success status and invoice number
 */
export async function processCheckout(payload: CheckoutPayload): Promise<CheckoutResponse> {
  try {
    // Step 1: Validate stock BEFORE starting transaction
    const stockValidation = await validateCartStock(payload.items);
    if (!stockValidation.isValid) {
      return {
        success: false,
        error: "Insufficient stock for some items",
        insufficientStock: stockValidation.insufficientStock,
      };
    }

    // Step 2: Generate invoice number BEFORE transaction to reduce transaction time
    const invoiceNo = await generateInvoiceNumber();

    // Step 3: Execute atomic transaction with increased timeout
    const result = await prisma.$transaction(async (tx: any) => {

      // Create transaction header
      const transaction = await tx.transaction.create({
        data: {
          invoiceNo,
          subtotal: payload.subtotal,
          discount: payload.discount,
          total: payload.total,
          cash: payload.cash,
          change: payload.change,
          cashierId: payload.cashierId,
          notes: payload.notes,
        },
      });

      // Create transaction items and deduct stock
      for (const item of payload.items) {
        // Create transaction item (historical record)
        await tx.transactionItem.create({
          data: {
            transactionId: transaction.id,
            productId: item.productId,
            unitName: item.unitName,
            quantity: item.quantity,
            priceAtTime: item.priceAtTime,
            subtotal: item.quantity * item.priceAtTime,
          },
        });

        // Calculate stock deduction in BASE UNITS
        const stockToDeduct = item.quantity * item.conversionFactor;

        // DEBUG: Can be enabled via env flag if needed
        // const productBefore = await tx.product.findUnique({ where: { id: item.productId }, select: { stock: true, name: true } });

        // Deduct stock from product
        const updatedProduct = await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: stockToDeduct,
            },
          },
        });

        // DEBUG: Stock deduction completed for item

        // Create stock history for audit trail
        await tx.stockHistory.create({
          data: {
            productId: item.productId,
            type: "SALE",
            quantity: -stockToDeduct, // Negative for deduction
            notes: `Sale - Invoice ${invoiceNo}`,
            createdBy: payload.cashierId,
          },
        });

        // Safety check: Ensure stock didn't go negative
        if (updatedProduct.stock < 0) {
          throw new Error(`Stock became negative for product ${item.productId}`);
        }
      }

      return { invoiceNo, transactionId: transaction.id };
    }, {
      maxWait: 10000,  // Maximum time to wait for a transaction to start (10s)
      timeout: 30000,  // Maximum time for the transaction to complete (30s)
    });

    return {
      success: true,
      invoiceNo: result.invoiceNo,
      transactionId: result.transactionId,
    };
  } catch (error) {
    console.error("Checkout error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Checkout failed",
    };
  }
}

// ============================================
// STOCK ADJUSTMENT
// ============================================

/**
 * Adjust stock for a product (for receiving stock, corrections, etc.)
 * @param productId - Product UUID
 * @param quantity - Quantity to add (positive) or deduct (negative) in BASE UNITS
 * @param type - Type of adjustment ("PURCHASE", "ADJUSTMENT", "RETURN")
 * @param notes - Reason for adjustment
 * @param userId - User performing the adjustment
 */
export async function adjustStock(
  productId: string,
  quantity: number,
  type: "PURCHASE" | "ADJUSTMENT" | "RETURN",
  notes: string,
  userId?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await prisma.$transaction(async (tx: any) => {
      // Update product stock
      await tx.product.update({
        where: { id: productId },
        data: {
          stock: {
            increment: quantity,
          },
        },
      });

      // Create stock history
      await tx.stockHistory.create({
        data: {
          productId,
          type,
          quantity,
          notes,
          createdBy: userId,
        },
      });
    }, {
      maxWait: 5000,
      timeout: 15000,
    });

    return { success: true };
  } catch (error) {
    console.error("Stock adjustment error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Stock adjustment failed",
    };
  }
}

// ============================================
// PRODUCT SEARCH FOR POS
// ============================================

/**
 * Search products for POS interface
 * Returns products with their selling units
 */
export async function searchProductsForPOS(query: string) {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        {
          units: {
            some: {
              barcode: query,
            },
          },
        },
      ],
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
      units: {
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          conversionFactor: true,
          sellPrice: true,
          barcode: true,
        },
      },
    },
    take: 20,
  });

  return products;
}
