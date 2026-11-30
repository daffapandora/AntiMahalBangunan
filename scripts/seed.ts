import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import "dotenv/config";

const databaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL or DIRECT_URL required");

const pool = new Pool({ connectionString: databaseUrl });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...\n");

  const managerLogin = process.env.SEED_MANAGER_LOGIN_ID?.trim() || `mgr_${randomBytes(3).toString("hex")}`;
  const managerPassword = process.env.SEED_MANAGER_PASSWORD?.trim() || randomBytes(8).toString("hex");
  const kasirLogin = process.env.SEED_KASIR_LOGIN_ID?.trim() || `ksr_${randomBytes(3).toString("hex")}`;
  const kasirPassword = process.env.SEED_KASIR_PASSWORD?.trim() || randomBytes(8).toString("hex");

  // 1. Create default Manager user
  const managerExists = await prisma.user.findFirst({
    where: { loginId: managerLogin },
  });

  if (!managerExists) {
    const hash = await bcrypt.hash(managerPassword, 10);
    await prisma.user.create({
      data: {
        loginId: managerLogin,
        namaLogin: "Manager",
        passwordHash: hash,
        aksesLevel: "Manager",
        status: true,
      },
    });
    console.log(`✅ Manager user created (login: ${managerLogin} / pass: ${managerPassword})`);
  } else {
    console.log(`⏭️  Manager user ${managerLogin} already exists, skipping.`);
  }

  // 2. Create default Kasir user
  const kasirExists = await prisma.user.findFirst({
    where: { loginId: kasirLogin },
  });

  if (!kasirExists) {
    const hash = await bcrypt.hash(kasirPassword, 10);
    await prisma.user.create({
      data: {
        loginId: kasirLogin,
        namaLogin: "Kasir 1",
        passwordHash: hash,
        aksesLevel: "Kasir",
        status: true,
      },
    });
    console.log(`✅ Kasir user created (login: ${kasirLogin} / pass: ${kasirPassword})`);
  }

  // 3. Create default "UMUM" customer
  const umumExists = await prisma.customer.findFirst({
    where: { kode: "UMUM" },
  });

  if (!umumExists) {
    await prisma.customer.create({
      data: {
        kode: "UMUM",
        nama: "-",
        top: 0,
        plafond: 0,
        jenisHarga: "Normal",
        status: true,
      },
    });
    console.log("✅ Customer UMUM created");
  }

  // 4. Create default Kas (cash register)
  const kasExists = await prisma.kasBank.findFirst({
    where: { kode: "KAS01" },
  });

  if (!kasExists) {
    await prisma.kasBank.create({
      data: {
        kode: "KAS01",
        nama: "Kas Kasir",
        tipe: "Kas",
        saldoAwal: 0,
        status: true,
      },
    });
    console.log("✅ Kas Kasir (KAS01) created");
  }

  // 5. Seed some sample categories
  const categories = [
    { kode: "KRM", nama: "Keramik" },
    { kode: "SMN", nama: "Semen" },
    { kode: "BSI", nama: "Besi & Baja" },
    { kode: "CAT", nama: "Cat" },
    { kode: "KYU", nama: "Kayu" },
    { kode: "PPA", nama: "Pipa PVC" },
    { kode: "ELK", nama: "Elektrikal" },
    { kode: "ATP", nama: "Atap" },
    { kode: "PSR", nama: "Pasir & Batu" },
    { kode: "ALT", nama: "Alat Tukang" },
    { kode: "KCA", nama: "Kaca & Glassblock" },
  ];

  for (const cat of categories) {
    const exists = await prisma.kategori.findFirst({ where: { kode: cat.kode } });
    if (!exists) {
      await prisma.kategori.create({
        data: { kode: cat.kode, nama: cat.nama, status: true },
      });
    }
  }
  console.log(`✅ ${categories.length} kategori seeded`);

  // 6. Seed basic satuan
  const satuans = [
    { kode: "PCS", nama: "Pcs", konversi: 1 },
    { kode: "DUS", nama: "Dus", konversi: 1 },
    { kode: "SAK", nama: "Sak", konversi: 1 },
    { kode: "BTG", nama: "Batang", konversi: 1 },
    { kode: "LBR", nama: "Lembar", konversi: 1 },
    { kode: "KG", nama: "Kg", konversi: 1 },
    { kode: "COLT", nama: "Colt", konversi: 1 },
    { kode: "MTR", nama: "Meter", konversi: 1 },
    { kode: "ROL", nama: "Roll", konversi: 1 },
    { kode: "SET", nama: "Set", konversi: 1 },
  ];

  for (const sat of satuans) {
    const exists = await prisma.satuan.findFirst({ where: { kode: sat.kode } });
    if (!exists) {
      await prisma.satuan.create({
        data: { kode: sat.kode, nama: sat.nama, konversi: sat.konversi, status: true },
      });
    }
  }
  console.log(`✅ ${satuans.length} satuan seeded`);

  console.log("\n🎉 Seeding complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });