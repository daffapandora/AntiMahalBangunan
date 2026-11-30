// lib/pos-logic.ts
// POS business helpers aligned to current Prisma schema

import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { generateNomor } from "./nomor-dokumen";
import { CartItem, CheckoutPayload, CheckoutResponse } from "./types";

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  if (value && typeof value === "object" && "toString" in value) {
    return Number((value as { toString(): string }).toString());
  }
  return 0;
}

export function calculateCartTotal(items: CartItem[]): {
  subtotal: number;
  discount: number;
  total: number;
} {
  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
  const discount = 0;
  const total = subtotal - discount;
  return { subtotal, discount, total };
}

export function calculateItemSubtotal(quantity: number, price: number): number {
  return quantity * price;
}

export async function validateStock(
  productId: string,
  requestedQuantity: number
): Promise<{
  isValid: boolean;
  availableStock: number;
}> {
  const id = Number(productId);
  if (!id) return { isValid: false, availableStock: 0 };

  const stok = await prisma.stokBarang.findUnique({
    where: {
      barangId_lokasi: {
        barangId: id,
        lokasi: "Toko",
      },
    },
    select: { stok: true },
  });

  const availableStock = toNumber(stok?.stok ?? 0);
  return {
    isValid: availableStock >= requestedQuantity,
    availableStock,
  };
}

export async function validateCartStock(items: CheckoutPayload["items"]): Promise<{
  isValid: boolean;
  insufficientStock: { productId: string; productName: string; requested: number; available: number }[];
}> {
  const ids = items.map((i) => Number(i.productId)).filter((id) => Number.isFinite(id));
  const products = await prisma.barang.findMany({
    where: { id: { in: ids }, status: true },
    include: {
      stokBarang: {
        where: { lokasi: "Toko" },
        select: { stok: true },
      },
    },
  });

  const map = new Map(products.map((p) => [p.id, p]));
  const insufficientStock: { productId: string; productName: string; requested: number; available: number }[] = [];

  for (const item of items) {
    const id = Number(item.productId);
    const product = map.get(id);
    const requested = Number(item.quantity) * Number(item.conversionFactor || 1);
    if (!product) {
      insufficientStock.push({
        productId: item.productId,
        productName: "Unknown Product",
        requested,
        available: 0,
      });
      continue;
    }

    const available = toNumber(product.stokBarang[0]?.stok ?? 0);
    if (available < requested) {
      insufficientStock.push({
        productId: item.productId,
        productName: product.nama,
        requested,
        available,
      });
    }
  }

  return {
    isValid: insufficientStock.length === 0,
    insufficientStock,
  };
}

export async function generateInvoiceNumber(): Promise<string> {
  return generateNomor("FJ", new Date());
}

export async function processCheckout(payload: CheckoutPayload): Promise<CheckoutResponse> {
  try {
    const validation = await validateCartStock(payload.items);
    if (!validation.isValid) {
      return {
        success: false,
        error: "Insufficient stock for some items",
        insufficientStock: validation.insufficientStock,
      };
    }

    const now = new Date();
    const invoiceNo = await generateInvoiceNumber();

    const customer =
      (await prisma.customer.findFirst({ where: { kode: "UMUM", status: true } })) ||
      (await prisma.customer.create({
        data: {
          kode: "UMUM",
          nama: "Customer Umum",
          status: true,
        },
      }));

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const faktur = await tx.fakturJual.create({
        data: {
          nomor: invoiceNo,
          tanggal: now,
          customerId: customer.id,
          subtotal: Number(payload.subtotal || 0),
          diskon: Number(payload.discount || 0),
          total: Number(payload.total || 0),
          titipan: Number(payload.cash || 0),
          tipeBayar: "Tunai",
          statusBayar: "Lunas",
          userId: Number(payload.cashierId || 1),
          keterangan: payload.notes,
        },
      });

      for (const item of payload.items) {
        const barangId = Number(item.productId);
        const qty = Number(item.quantity || 0);
        const conversion = Number(item.conversionFactor || 1);
        const required = qty * conversion;
        const barang = await tx.barang.findUnique({ where: { id: barangId } });
        if (!barang) {
          throw new Error(`Product not found: ${item.productId}`);
        }

        await tx.fakturJualDetail.create({
          data: {
            fjId: faktur.id,
            barangId,
            satuanId: barang.satuanId,
            qty,
            harga: Number(item.priceAtTime || 0),
            diskonPersen: 0,
            total: qty * Number(item.priceAtTime || 0),
          },
        });

        await tx.stokBarang.upsert({
          where: {
            barangId_lokasi: {
              barangId,
              lokasi: "Toko",
            },
          },
          update: {
            stok: {
              decrement: required,
            },
          },
          create: {
            barangId,
            lokasi: "Toko",
            stok: -required,
          },
        });
      }

      return faktur;
    });

    return {
      success: true,
      invoiceNo,
      transactionId: String(result.id),
    };
  } catch (error) {
    console.error("Checkout error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Checkout failed",
    };
  }
}

export async function adjustStock(
  productId: string,
  quantity: number,
  _type: "PURCHASE" | "ADJUSTMENT" | "RETURN",
  _notes: string,
  _userId?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    void _type;
    void _notes;
    void _userId;
    const barangId = Number(productId);
    if (!barangId) {
      return { success: false, error: "Invalid product ID" };
    }

    await prisma.stokBarang.upsert({
      where: {
        barangId_lokasi: {
          barangId,
          lokasi: "Toko",
        },
      },
      update: {
        stok: {
          increment: Number(quantity || 0),
        },
      },
      create: {
        barangId,
        lokasi: "Toko",
        stok: Number(quantity || 0),
      },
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

export async function searchProductsForPOS(query: string) {
  const products = await prisma.barang.findMany({
    where: {
      status: true,
      OR: [
        { nama: { contains: query, mode: "insensitive" } },
        { kode: { contains: query, mode: "insensitive" } },
        { barcode: { contains: query, mode: "insensitive" } },
      ],
    },
    include: {
      kategori: { select: { id: true, nama: true } },
      satuan: { select: { id: true, nama: true } },
      stokBarang: {
        where: { lokasi: "Toko" },
        select: { stok: true },
      },
    },
    take: 20,
  });

  return products.map((p) => ({
    id: String(p.id),
    name: p.nama,
    category: { id: p.kategori.id, name: p.kategori.nama },
    units: [
      {
        id: String(p.satuan.id),
        name: p.satuan.nama,
        conversionFactor: 1,
        sellPrice: toNumber(p.het),
        barcode: p.barcode,
      },
    ],
    stock: toNumber(p.stokBarang[0]?.stok ?? 0),
  }));
}
