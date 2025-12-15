// scripts/seed.ts
// Run with: npx tsx scripts/seed.ts

import "dotenv/config";
import { prisma } from "../lib/db";
import { Role } from "../lib/types";
import { hashPassword } from "../lib/auth";

async function main() {
  console.log("🌱 Starting database seeding...");

  // Create Admin User
  const adminExists = await prisma.user.findUnique({
    where: { username: "admin" },
  });

  if (!adminExists) {
    const adminPassword = await hashPassword("admin123");
    await prisma.user.create({
      data: {
        name: "Administrator",
        username: "admin",
        passwordHash: adminPassword,
        role: Role.ADMIN,
      },
    });
    console.log("✅ Admin user created (admin / admin123)");
  } else {
    console.log("ℹ️  Admin user already exists");
  }

  // Create Cashier User
  const cashierExists = await prisma.user.findUnique({
    where: { username: "cashier1" },
  });

  if (!cashierExists) {
    const cashierPassword = await hashPassword("cashier123");
    await prisma.user.create({
      data: {
        name: "Kasir 1",
        username: "cashier1",
        passwordHash: cashierPassword,
        role: Role.CASHIER,
      },
    });
    console.log("✅ Cashier user created (cashier1 / cashier123)");
  } else {
    console.log("ℹ️  Cashier user already exists");
  }

  // Create Categories
  const categories = [
    { name: "Semen & Bahan Bangunan", slug: "semen-bahan-bangunan" },
    { name: "Paku & Baut", slug: "paku-baut" },
    { name: "Cat & Finishing", slug: "cat-finishing" },
    { name: "Kayu & Triplek", slug: "kayu-triplek" },
    { name: "Pasir & Kerikil", slug: "pasir-kerikil" },
  ];

  for (const cat of categories) {
    const exists = await prisma.category.findFirst({
      where: { slug: cat.slug },
    });

    if (!exists) {
      await prisma.category.create({ data: cat });
      console.log(`✅ Category created: ${cat.name}`);
    }
  }

  // Create Sample Products
  const semenCategory = await prisma.category.findFirst({
    where: { slug: "semen-bahan-bangunan" },
  });

  const pakuCategory = await prisma.category.findFirst({
    where: { slug: "paku-baut" },
  });

  if (semenCategory) {
    const semenExists = await prisma.product.findFirst({
      where: { name: "Semen Gresik 50kg" },
    });

    if (!semenExists) {
      await prisma.product.create({
        data: {
          name: "Semen Gresik 50kg",
          categoryId: semenCategory.id,
          description: "Semen berkualitas tinggi untuk konstruksi",
          baseUnit: "Sak",
          stock: 100,
          minStock: 20,
          supplierName: "PT Semen Gresik",
          units: {
            create: [
              {
                name: "Sak",
                conversionFactor: 1,
                buyPrice: 60000,
                sellPrice: 65000,
                barcode: "8992745330012",
              },
              {
                name: "DO (50 Sak)",
                conversionFactor: 50,
                buyPrice: 2900000,
                sellPrice: 3100000,
              },
            ],
          },
        },
      });
      console.log("✅ Product created: Semen Gresik 50kg");
    }
  }

  if (pakuCategory) {
    const pakuExists = await prisma.product.findFirst({
      where: { name: "Paku Payung 5cm" },
    });

    if (!pakuExists) {
      await prisma.product.create({
        data: {
          name: "Paku Payung 5cm",
          categoryId: pakuCategory.id,
          description: "Paku payung untuk atap dan finishing",
          baseUnit: "Ons",
          stock: 500,
          minStock: 50,
          units: {
            create: [
              {
                name: "Ons",
                conversionFactor: 1,
                buyPrice: 1500,
                sellPrice: 2000,
              },
              {
                name: "Dus (100 Ons)",
                conversionFactor: 100,
                buyPrice: 140000,
                sellPrice: 180000,
                barcode: "8991234567890",
              },
            ],
          },
        },
      });
      console.log("✅ Product created: Paku Payung 5cm");
    }
  }

  console.log("🎉 Seeding completed!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
