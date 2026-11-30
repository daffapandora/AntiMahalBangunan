import { LokasiStok, Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { generateNomor } from "@/lib/nomor-dokumen";
import { assertCurrentPeriodOpen } from "@/lib/period-lock";
import { createAuditLog, getClientIP } from "@/lib/audit";
import { appCache } from "@/lib/cache";
import { validateStockTransfer } from "@/lib/domain-controllers";

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  if (value && typeof value === "object" && "toString" in value) {
    return Number((value as { toString(): string }).toString());
  }
  return 0;
}

export async function GET(request: NextRequest) {
  try {
    const { user } = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_MUTASI)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const [rows, products] = await Promise.all([
      prisma.mutasiAntarBarang.findMany({
        include: {
          barangAsal: { select: { id: true, kode: true, nama: true, satuan: { select: { nama: true } } } },
          user: { select: { namaLogin: true } },
        },
        orderBy: [{ tanggal: "desc" }, { id: "desc" }],
        take: 100,
      }),
      prisma.barang.findMany({
        where: { status: true },
        include: {
          satuan: { select: { id: true, nama: true, konversi: true } },
          stokBarang: { select: { lokasi: true, stok: true } },
        },
        orderBy: { nama: "asc" },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: rows.map((row) => ({
        id: row.id,
        nomor: row.nomor,
        tanggal: row.tanggal.toISOString(),
        barangId: row.brgAsalId,
        barangKode: row.barangAsal.kode,
        barangNama: row.barangAsal.nama,
        satuanNama: row.barangAsal.satuan.nama,
        qtyKeluar: toNumber(row.qtyKeluar),
        qtyMasuk: toNumber(row.qtyMasuk),
        arahTransfer: row.gudang || "Gudang->Toko",
        keterangan: row.keterangan || "-",
        petugas: row.user.namaLogin,
      })),
      products: products.map((p) => ({
        id: p.id,
        kode: p.kode,
        nama: p.nama,
        satuanNama: p.satuan.nama,
        konversi: toNumber(p.satuan.konversi),
        minStok: toNumber(p.minStok),
        stokGudang: toNumber(p.stokBarang.find((s) => s.lokasi === "Gudang")?.stok ?? 0),
        stokToko: toNumber(p.stokBarang.find((s) => s.lokasi === "Toko")?.stok ?? 0),
      })),
    });
  } catch (error) {
    console.error("GET /api/gudang/mutasi error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_MUTASI)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const barangId = Number(body?.barangId);
    const qty = Number(body?.qty);
    const lokasiAsal = (body?.lokasiAsal || "Gudang") as LokasiStok;
    const lokasiTujuan = (body?.lokasiTujuan || "Toko") as LokasiStok;
    const keterangan = body?.keterangan ? String(body.keterangan).trim() : null;

    if (!Number.isInteger(barangId) || barangId <= 0) {
      return NextResponse.json({ success: false, error: "Barang wajib dipilih" }, { status: 400 });
    }

    await assertCurrentPeriodOpen();
    const now = new Date();
    const nomor = await generateNomor("MAB", now);

    const created = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const barang = await tx.barang.findUnique({
        where: { id: barangId },
        include: {
          satuan: { select: { konversi: true } },
          stokBarang: { select: { lokasi: true, stok: true } },
        },
      });

      if (!barang || !barang.status) {
        throw new Error("Barang tidak ditemukan atau tidak aktif");
      }

      const sourceStock = toNumber(barang.stokBarang.find((s) => s.lokasi === lokasiAsal)?.stok ?? 0);
      const { qtyDasar } = validateStockTransfer({
        lokasiAsal,
        lokasiTujuan,
        qty,
        conversionFactor: 1,
        availableSourceStock: sourceStock,
        barangNama: barang.nama,
      });

      await tx.stokBarang.update({
        where: { barangId_lokasi: { barangId: barang.id, lokasi: lokasiAsal } },
        data: { stok: { decrement: qtyDasar } },
      });

      await tx.stokBarang.upsert({
        where: { barangId_lokasi: { barangId: barang.id, lokasi: lokasiTujuan } },
        update: { stok: { increment: qtyDasar } },
        create: { barangId: barang.id, lokasi: lokasiTujuan, stok: qtyDasar },
      });

      return tx.mutasiAntarBarang.create({
        data: {
          nomor,
          tanggal: now,
          brgAsalId: barang.id,
          brgTujuanId: barang.id,
          qtyKeluar: qtyDasar,
          qtyMasuk: qtyDasar,
          gudang: `${lokasiAsal}->${lokasiTujuan}`,
          keterangan,
          userId: user.id,
        },
      });
    });

    await createAuditLog({
      userId: user.id,
      action: "CREATE",
      tableName: "mutasi_antar_barang",
      recordId: created.id,
      newData: {
        nomor: created.nomor,
        barangId,
        arahTransfer: `${lokasiAsal}->${lokasiTujuan}`,
        qty,
      },
      ipAddress: getClientIP(request.headers),
    });

    await appCache.invalidatePrefix("products:");

    return NextResponse.json(
      { success: true, id: created.id, nomor: created.nomor },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/gudang/mutasi error:", error);
    if (error instanceof Error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
