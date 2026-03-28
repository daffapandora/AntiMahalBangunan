// lib/nomor-dokumen.ts
// Auto-generate nomor dokumen: KODE/MMYY/XXXXX
// Dengan atomic increment per tipe per bulan

import { prisma } from "./db";

/**
 * Tipe kode dokumen yang tersedia
 */
export const TIPE_DOKUMEN = {
    FJ: "FJ",     // Faktur Jual
    FB: "FB",     // Faktur Beli
    PO: "PO",     // Purchase Order
    GRN: "GRN",   // Penerimaan Barang
    RJ: "RJ",     // Retur Jual
    RPB: "RPB",   // Retur Pembelian Barang
    TP: "TP",     // Terima Pelunasan (Piutang)
    PHU: "PHU",   // Pelunasan Hutang
    DP: "DP",     // Down Payment
    KDP: "KDP",   // Kembali DP
    PBY: "PBY",   // Pengeluaran Biaya
    PP: "PP",     // Penerimaan Pendapatan
    MD: "MD",     // Mutasi Dana
    CG: "CG",     // Cek/Giro
    SO: "SO",     // Sales Order (pemesanan)
    MAB: "MAB",   // Mutasi Antar Barang
    SOP: "SOP",   // Stok Opname
    PBB: "PBB",   // Pengeluaran Barang Biaya
} as const;

export type TipeDokumen = keyof typeof TIPE_DOKUMEN;

/**
 * Generate nomor dokumen format: KODE/MMYY/XXXXX
 * Contoh: FJ/0326/02906
 *
 * @param tipe - Tipe dokumen (FJ, FB, PO, dll)
 * @param tanggal - Tanggal transaksi (untuk menentukan MMYY)
 * @returns Nomor dokumen yang sudah digenerate
 */
export async function generateNomor(tipe: string, tanggal: Date): Promise<string> {
    const month = (tanggal.getMonth() + 1).toString().padStart(2, "0");
    const year = tanggal.getFullYear().toString().slice(-2);
    const bulan = `${month}${year}`; // "0326" = Maret 2026

    // Atomic increment with upsert
    const result = await prisma.$transaction(async (tx) => {
        // Try to find existing record
        const existing = await tx.nomorDokumen.findUnique({
            where: { tipe_bulan: { tipe, bulan } },
        });

        if (existing) {
            // Increment existing
            const updated = await tx.nomorDokumen.update({
                where: { id: existing.id },
                data: { lastNumber: { increment: 1 } },
            });
            return updated.lastNumber;
        } else {
            // Create new
            const created = await tx.nomorDokumen.create({
                data: { tipe, bulan, lastNumber: 1 },
            });
            return created.lastNumber;
        }
    });

    // Pad nomor ke 5 digit
    const nomor = result.toString().padStart(5, "0");
    return `${tipe}/${bulan}/${nomor}`;
}
