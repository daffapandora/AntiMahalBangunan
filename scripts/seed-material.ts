import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";

const databaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL or DIRECT_URL required");

const pool = new Pool({ connectionString: databaseUrl });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🏗️ Seeding Data Real Toko Bahan Bangunan (TB. AntiMahal Bangunan)...\n");

  // 1. Pastikan Kategori ada
  const katSemen = await prisma.kategori.upsert({
    where: { kode: "SMN" },
    update: {},
    create: { kode: "SMN", nama: "Semen & Mortar", status: true },
  });

  const katPaku = await prisma.kategori.upsert({
    where: { kode: "BSI" },
    update: {},
    create: { kode: "BSI", nama: "Besi, Baut & Paku", status: true },
  });

  const katPipa = await prisma.kategori.upsert({
    where: { kode: "PPA" },
    update: {},
    create: { kode: "PPA", nama: "Pipa & Fitting", status: true },
  });

  const katCat = await prisma.kategori.upsert({
    where: { kode: "CAT" },
    update: {},
    create: { kode: "CAT", nama: "Cat & Pelapis", status: true },
  });

  // 2. Pastikan Satuan Konversi ada
  const satSak = await prisma.satuan.upsert({
    where: { kode: "SAK" },
    update: { konversi: 1 },
    create: { kode: "SAK", nama: "Sak (50 Kg)", konversi: 1, status: true },
  });

  const satDus = await prisma.satuan.upsert({
    where: { kode: "DUS" },
    update: { konversi: 100 },
    create: { kode: "DUS", nama: "Dus (100 Ons)", konversi: 100, status: true },
  });

  const satOns = await prisma.satuan.upsert({
    where: { kode: "ONS" },
    update: { konversi: 1 },
    create: { kode: "ONS", nama: "Ons (Satuan Dasar)", konversi: 1, status: true },
  });

  const satBtg = await prisma.satuan.upsert({
    where: { kode: "BTG" },
    update: { konversi: 1 },
    create: { kode: "BTG", nama: "Batang (4 Meter)", konversi: 1, status: true },
  });

  const satKlg = await prisma.satuan.upsert({
    where: { kode: "KLG" },
    update: { konversi: 1 },
    create: { kode: "KLG", nama: "Kaleng (5 Kg)", konversi: 1, status: true },
  });

  // 3. Pastikan Rekanan Supplier ada
  const supSemen = await prisma.supplier.upsert({
    where: { kode: "SUP-01" },
    update: {},
    create: {
      kode: "SUP-01",
      nama: "PT. Semen Indonesia Distributor",
      alamat: "Kawasan Industri Candi, Semarang",
      noTelp1: "024-7601234",
      top: 30,
      status: true,
    },
  });

  const supBesi = await prisma.supplier.upsert({
    where: { kode: "SUP-02" },
    update: {},
    create: {
      kode: "SUP-02",
      nama: "CV. Logam Perkasa Abadi",
      alamat: "Jl. Industri Metal No. 45, Semarang",
      noTelp1: "024-7654321",
      top: 14,
      status: true,
    },
  });

  // 4. Data Produk Material Bangunan Riil
  const materialProducts = [
    {
      kode: "BRG-SMN-01",
      nama: "Semen Gresik PPC 50 Kg",
      kategoriId: katSemen.id,
      satuanId: satSak.id,
      hargaBeli: 62000,
      margin: 12.9,
      het: 70000,
      minStok: 20,
      barcode: "899100100001",
      stokToko: 50,
      stokGudang: 200,
    },
    {
      kode: "BRG-PKU-01",
      nama: "Paku Payung Ulir Seng",
      kategoriId: katPaku.id,
      satuanId: satOns.id, // Satuan dasar Ons
      hargaBeli: 1800,
      margin: 22.2,
      het: 2500, // Rp 2.500 per ons
      minStok: 50,
      barcode: "899100100002",
      stokToko: 300, // 300 Ons di toko
      stokGudang: 1000,
    },
    {
      kode: "BRG-PPA-01",
      nama: "Pipa PVC Wavin AW 1/2 Inch 4M",
      kategoriId: katPipa.id,
      satuanId: satBtg.id,
      hargaBeli: 24000,
      margin: 16.6,
      het: 28000,
      minStok: 15,
      barcode: "899100100003",
      stokToko: 25,
      stokGudang: 100,
    },
    {
      kode: "BRG-CAT-01",
      nama: "Cat Tembok Dulux Catylac Putih 5 Kg",
      kategoriId: katCat.id,
      satuanId: satKlg.id,
      hargaBeli: 135000,
      margin: 14.8,
      het: 155000,
      minStok: 5,
      barcode: "899100100004",
      stokToko: 12,
      stokGudang: 30,
    },
    {
      kode: "BRG-CAT-02",
      nama: "Cat Kayu & Besi Avian Hitam 1 Kg",
      kategoriId: katCat.id,
      satuanId: satKlg.id,
      hargaBeli: 65000,
      margin: 15.3,
      het: 75000,
      minStok: 4,
      barcode: "899100100005",
      stokToko: 3, // Kondisi stok kritis (< minStok)
      stokGudang: 10,
    },
  ];

  for (const prod of materialProducts) {
    const barang = await prisma.barang.upsert({
      where: { kode: prod.kode },
      update: {
        nama: prod.nama,
        hargaBeli: prod.hargaBeli,
        margin: prod.margin,
        het: prod.het,
        minStok: prod.minStok,
        barcode: prod.barcode,
      },
      create: {
        kode: prod.kode,
        nama: prod.nama,
        kategoriId: prod.kategoriId,
        satuanId: prod.satuanId,
        hargaBeli: prod.hargaBeli,
        margin: prod.margin,
        het: prod.het,
        minStok: prod.minStok,
        barcode: prod.barcode,
        status: true,
      },
    });

    // Inisialisasi stok toko
    await prisma.stokBarang.upsert({
      where: {
        barangId_lokasi: {
          barangId: barang.id,
          lokasi: "Toko",
        },
      },
      update: { stok: prod.stokToko },
      create: {
        barangId: barang.id,
        lokasi: "Toko",
        stok: prod.stokToko,
      },
    });

    // Inisialisasi stok gudang
    await prisma.stokBarang.upsert({
      where: {
        barangId_lokasi: {
          barangId: barang.id,
          lokasi: "Gudang",
        },
      },
      update: { stok: prod.stokGudang },
      create: {
        barangId: barang.id,
        lokasi: "Gudang",
        stok: prod.stokGudang,
      },
    });

    console.log(`✅ Produk material ${prod.nama} disinkronkan (Toko: ${prod.stokToko}, Gudang: ${prod.stokGudang})`);
  }

  console.log("\n🎉 Seeding material riil TB. AntiMahal Bangunan selesai!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding gagal:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
