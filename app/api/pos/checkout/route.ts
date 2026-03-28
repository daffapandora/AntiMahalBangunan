import { NextRequest, NextResponse } from "next/server";
import type { Prisma, TipeBayarFJ } from "@prisma/client";
import { prisma } from "@/lib/db";
import { verifyAccessToken } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { generateNomor } from "@/lib/nomor-dokumen";

interface CheckoutItem {
  productId: string;
  unitId: string;
  unitName: string;
  quantity: number;
  priceAtTime: number;
  conversionFactor: number;
}

interface CheckoutPayload {
  items: CheckoutItem[];
  subtotal: number;
  discount: number;
  total: number;
  cash: number;
  change: number;
  customerName?: string | null;
  notes?: string;
}

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  if (value && typeof value === "object" && "toString" in value) {
    return Number((value as { toString(): string }).toString());
  }
  return 0;
}

function detectPaymentType(notes?: string): TipeBayarFJ {
  const normalized = (notes || "").toLowerCase();
  if (normalized.includes("tunai")) return "Tunai";
  if (normalized.includes("piutang")) return "Piutang";
  if (normalized.includes("bayar ditempat")) return "BayarDitempat";
  return "Debit";
}

export async function POST(request: NextRequest) {
  try {
    const accessToken = request.cookies.get("access_token")?.value;
    const user = accessToken ? verifyAccessToken(accessToken) : null;

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_FAKTUR_JUAL)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const payload = (await request.json()) as CheckoutPayload;
    if (!Array.isArray(payload.items) || payload.items.length === 0) {
      return NextResponse.json({ success: false, error: "Cart is empty" }, { status: 400 });
    }

    const now = new Date();
    const nomor = await generateNomor("FJ", now);

    const customer =
      (await prisma.customer.findFirst({ where: { kode: "UMUM", status: true } })) ||
      (await prisma.customer.create({
        data: {
          kode: "UMUM",
          nama: "Customer Umum",
          status: true,
        },
      }));

    const kasBank = await prisma.kasBank.findFirst({
      where: { status: true, tipe: "Kas" },
      orderBy: { id: "asc" },
    });

    const itemsById = new Map(payload.items.map((i) => [Number(i.productId), i]));
    const productIds = [...itemsById.keys()].filter((id) => Number.isFinite(id));

    const products = await prisma.barang.findMany({
      where: { id: { in: productIds }, status: true },
      include: {
        stokBarang: {
          where: { lokasi: "Toko" },
          select: { stok: true },
        },
      },
    });

    if (products.length !== productIds.length) {
      return NextResponse.json({ success: false, error: "Beberapa produk tidak ditemukan" }, { status: 400 });
    }

    for (const product of products) {
      const item = itemsById.get(product.id);
      if (!item) continue;
      const required = Number(item.quantity) * Number(item.conversionFactor || 1);
      const available = toNumber(product.stokBarang[0]?.stok ?? 0);
      if (available < required) {
        return NextResponse.json(
          {
            success: false,
            error: `Stok tidak cukup untuk ${product.nama}. Tersedia ${available}`,
          },
          { status: 400 }
        );
      }
    }

    const paymentType = detectPaymentType(payload.notes);

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const faktur = await tx.fakturJual.create({
        data: {
          nomor,
          tanggal: now,
          customerId: customer.id,
          subtotal: Number(payload.subtotal || 0),
          diskon: Number(payload.discount || 0),
          total: Number(payload.total || 0),
          titipan: Number(payload.cash || 0),
          tipeBayar: paymentType,
          kasBankId: kasBank?.id,
          statusBayar: "Lunas",
          keterangan: payload.customerName ? `Customer: ${payload.customerName}` : payload.notes,
          userId: user.id,
        },
      });

      for (const product of products) {
        const item = itemsById.get(product.id);
        if (!item) continue;

        const qty = Number(item.quantity || 0);
        const conv = Number(item.conversionFactor || 1);
        const required = qty * conv;
        const price = Number(item.priceAtTime || 0);

        await tx.fakturJualDetail.create({
          data: {
            fjId: faktur.id,
            barangId: product.id,
            satuanId: product.satuanId,
            qty,
            harga: price,
            diskonPersen: 0,
            total: qty * price,
          },
        });

        await tx.stokBarang.upsert({
          where: {
            barangId_lokasi: {
              barangId: product.id,
              lokasi: "Toko",
            },
          },
          update: {
            stok: {
              decrement: required,
            },
          },
          create: {
            barangId: product.id,
            lokasi: "Toko",
            stok: -required,
          },
        });
      }

      return faktur;
    });

    return NextResponse.json({
      success: true,
      invoiceNo: result.nomor,
      transactionId: result.id,
    });
  } catch (error) {
    console.error("POST /api/pos/checkout error:", error);
    return NextResponse.json({ success: false, error: "Checkout failed" }, { status: 500 });
  }
}
