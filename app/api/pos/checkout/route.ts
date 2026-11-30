import { NextRequest, NextResponse } from "next/server";
import type { Prisma, TipeBayarFJ } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { generateNomor } from "@/lib/nomor-dokumen";
import { appCache } from "@/lib/cache";
import {
  evaluateMinStockAlert,
  roundMoney,
  validateCashPayment,
  validateCheckoutTotals,
  validateStoreStockAvailability,
  type LowStockAlert,
  type StockSnapshot,
} from "@/lib/domain-controllers";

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
  paymentType: TipeBayarFJ;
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

function isValidPaymentType(value: unknown): value is TipeBayarFJ {
  return value === "Tunai" || value === "Piutang" || value === "BayarDitempat" || value === "Debit";
}

export async function POST(request: NextRequest) {
  try {
    const { user, newAccessToken } = await getAuthenticatedUser(request);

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

    if (!isValidPaymentType(payload.paymentType)) {
      return NextResponse.json({ success: false, error: "Metode pembayaran tidak valid" }, { status: 400 });
    }

    const parsedDiscount = toNumber(payload.discount);
    const parsedCash = toNumber(payload.cash);
    const sanitizedItems = payload.items.map((item) => ({
      ...item,
      quantity: toNumber(item.quantity),
      conversionFactor: toNumber(item.conversionFactor || 1),
      priceAtTime: toNumber(item.priceAtTime),
    }));

    let calculatedSubtotal: number;
    let finalTotal: number;
    try {
      const totals = validateCheckoutTotals(
        sanitizedItems,
        parsedDiscount,
        toNumber(payload.subtotal),
        toNumber(payload.total)
      );
      calculatedSubtotal = totals.calculatedSubtotal;
      finalTotal = totals.finalTotal;
      validateCashPayment(payload.paymentType, parsedCash, finalTotal);
    } catch (validationError) {
      const message =
        validationError instanceof Error ? validationError.message : "Data transaksi tidak valid";
      return NextResponse.json({ success: false, error: message }, { status: 400 });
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

    const itemsById = new Map(sanitizedItems.map((i) => [Number(i.productId), i]));
    const productIds = [...itemsById.keys()].filter((id) => Number.isFinite(id));

    const paymentType = payload.paymentType;
    const lowStockAlerts: LowStockAlert[] = [];

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const productsInTx = await tx.barang.findMany({
        where: { id: { in: productIds }, status: true },
        include: {
          stokBarang: {
            select: { lokasi: true, stok: true },
          },
        },
      });

      if (productsInTx.length !== productIds.length) {
        throw new Error("Beberapa produk tidak ditemukan saat checkout");
      }

      const stockMap = new Map<number, StockSnapshot>(
        productsInTx.map((p) => [
          p.id,
          {
            barangId: p.id,
            nama: p.nama,
            tokoStock: toNumber(p.stokBarang.find((s) => s.lokasi === "Toko")?.stok ?? 0),
            gudangStock: toNumber(p.stokBarang.find((s) => s.lokasi === "Gudang")?.stok ?? 0),
            minStok: toNumber(p.minStok),
          },
        ])
      );

      // BR-03 & BR-04: Validasi ketat stok etalase Toko (tidak memotong Gudang secara diam-diam)
      const deductions = validateStoreStockAvailability(sanitizedItems, stockMap);

      const faktur = await tx.fakturJual.create({
        data: {
          nomor,
          tanggal: now,
          customerId: customer.id,
          subtotal: calculatedSubtotal,
          diskon: parsedDiscount,
          total: finalTotal,
          titipan: paymentType === "Tunai" ? parsedCash : finalTotal,
          tipeBayar: paymentType,
          kasBankId: kasBank?.id,
          statusBayar: "Lunas",
          keterangan: payload.customerName ? `Customer: ${payload.customerName}` : payload.notes,
          userId: user.id,
        },
      });

      const deductionMap = new Map(deductions.map((d) => [d.barangId, d]));

      for (const product of productsInTx) {
        const item = itemsById.get(product.id);
        const deduction = deductionMap.get(product.id);
        if (!item || !deduction) continue;

        const qty = item.quantity;
        const conv = item.conversionFactor;
        const price = item.priceAtTime;
        const parsedUnitId = Number(item.unitId);
        const resolvedSatuanId =
          Number.isInteger(parsedUnitId) && parsedUnitId > 0 ? parsedUnitId : product.satuanId;

        // BR-06: Simpan snapshot harga, satuan, dan rasio konversi saat transaksi terjadi
        await tx.fakturJualDetail.create({
          data: {
            fjId: faktur.id,
            barangId: product.id,
            satuanId: resolvedSatuanId,
            qty,
            harga: price,
            diskonPersen: 0,
            total: roundMoney(qty * price),
            keterangan: `satuan=${item.unitName || "-"};konversi=${conv}`,
          },
        });

        // BR-03 & BR-05: Pemotongan atomik khusus saldo lokasi Toko
        await tx.stokBarang.update({
          where: {
            barangId_lokasi: {
              barangId: product.id,
              lokasi: "Toko",
            },
          },
          data: {
            stok: {
              decrement: deduction.requiredBaseQty,
            },
          },
        });

        const alert = evaluateMinStockAlert(
          product.id,
          product.nama,
          deduction.remainingTokoStock,
          deduction.minStok
        );
        if (alert) {
          lowStockAlerts.push(alert);
        }
      }

      return faktur;
    });

    // Invalidate product catalog cache immediately after stock decrement
    await appCache.invalidatePrefix("products:");

    const response = NextResponse.json({
      success: true,
      invoiceNo: result.nomor,
      transactionId: result.id,
      lowStockAlerts,
    });

    if (newAccessToken) {
      response.cookies.set("access_token", newAccessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60,
        path: "/",
      });
    }

    return response;
  } catch (error) {
    console.error("POST /api/pos/checkout error:", error);
    if (error instanceof Error) {
      if (
        error.message.includes("Stok tidak cukup") ||
        error.message.includes("tidak ditemukan")
      ) {
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      }
    }
    return NextResponse.json({ success: false, error: "Checkout failed" }, { status: 500 });
  }
}
