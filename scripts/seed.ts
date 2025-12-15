// scripts/seed.ts
// Script untuk mengisi database dengan data awal
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Mulai seeding database...');

  // Hapus data lama di development
  if (process.env.NODE_ENV === 'development') {
    console.log('⚠️  Development mode: Menghapus data lama...');
    await prisma.transactionItem.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.stockHistory.deleteMany();
    await prisma.productUnit.deleteMany();
    await prisma.product.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();
  }

  // 1. Buat Users
  console.log('👤 Membuat users...');
  const adminPassword = await bcrypt.hash('admin123', 10);
  const cashierPassword = await bcrypt.hash('kasir123', 10);

  const admin = await prisma.user.create({
    data: {
      name: 'Admin Toko',
      username: 'admin',
      passwordHash: adminPassword,
      role: 'ADMIN',
      isActive: true,
    },
  });

  const cashier = await prisma.user.create({
    data: {
      name: 'Kasir 1',
      username: 'kasir',
      passwordHash: cashierPassword,
      role: 'CASHIER',
      isActive: true,
    },
  });

  console.log('✅ Users berhasil dibuat:');
  console.log('   - Admin: username=admin, password=admin123');
  console.log('   - Kasir: username=kasir, password=kasir123');

  // 2. Buat Categories
  console.log('\n📦 Membuat kategori produk...');
  const categories = await Promise.all([
    prisma.category.create({
      data: { name: 'Semen & Pasir', slug: 'semen-pasir' },
    }),
    prisma.category.create({
      data: { name: 'Cat & Finishing', slug: 'cat-finishing' },
    }),
    prisma.category.create({
      data: { name: 'Paku & Sekrup', slug: 'paku-sekrup' },
    }),
    prisma.category.create({
      data: { name: 'Kayu & Triplek', slug: 'kayu-triplek' },
    }),
    prisma.category.create({
      data: { name: 'Pipa & Plumbing', slug: 'pipa-plumbing' },
    }),
  ]);

  console.log(`✅ ${categories.length} kategori berhasil dibuat`);

  // 3. Buat Products dengan Units
  console.log('\n🏗️  Membuat produk dengan unit...');

  // Produk 1: Semen Gresik
  const semen = await prisma.product.create({
    data: {
      name: 'Semen Gresik',
      categoryId: categories[0].id,
      description: 'Semen Portland Type I - 50kg',
      baseUnit: 'Sak',
      stock: 100,
      minStock: 10,
      supplierName: 'PT Semen Indonesia',
      supplierCode: 'SGR-50',
      units: {
        create: [
          {
            name: 'Sak',
            conversionFactor: 1,
            buyPrice: 60000,
            sellPrice: 65000,
          },
          {
            name: 'DO (50 Sak)',
            conversionFactor: 50,
            buyPrice: 2950000,
            sellPrice: 3150000,
          },
        ],
      },
    },
  });

  // Produk 2: Cat Tembok Avitex
  const cat = await prisma.product.create({
    data: {
      name: 'Cat Tembok Avitex',
      categoryId: categories[1].id,
      description: 'Cat tembok interior - Putih',
      baseUnit: 'Kaleng',
      stock: 50,
      minStock: 5,
      units: {
        create: [
          {
            name: 'Kaleng 5kg',
            conversionFactor: 1,
            buyPrice: 85000,
            sellPrice: 95000,
          },
          {
            name: 'Kaleng 25kg',
            conversionFactor: 5,
            buyPrice: 400000,
            sellPrice: 450000,
          },
        ],
      },
    },
  });

  // Produk 3: Paku Payung
  const paku = await prisma.product.create({
    data: {
      name: 'Paku Payung',
      categoryId: categories[2].id,
      description: 'Paku payung ukuran 3 inch',
      baseUnit: 'Kg',
      stock: 200,
      minStock: 20,
      units: {
        create: [
          {
            name: 'Kg',
            conversionFactor: 1,
            buyPrice: 18000,
            sellPrice: 22000,
          },
          {
            name: 'Dus (25 Kg)',
            conversionFactor: 25,
            buyPrice: 425000,
            sellPrice: 520000,
          },
        ],
      },
    },
  });

  // Produk 4: Triplek 4mm
  const triplek = await prisma.product.create({
    data: {
      name: 'Triplek 4mm',
      categoryId: categories[3].id,
      description: 'Triplek ukuran 122x244 cm',
      baseUnit: 'Lembar',
      stock: 30,
      minStock: 5,
      units: {
        create: [
          {
            name: 'Lembar',
            conversionFactor: 1,
            buyPrice: 65000,
            sellPrice: 75000,
          },
          {
            name: 'Paket (10 Lembar)',
            conversionFactor: 10,
            buyPrice: 630000,
            sellPrice: 720000,
          },
        ],
      },
    },
  });

  // Produk 5: Pipa PVC 1/2 inch
  const pipa = await prisma.product.create({
    data: {
      name: 'Pipa PVC 1/2 inch',
      categoryId: categories[4].id,
      description: 'Pipa PVC air bersih 1/2 inch - 4 meter',
      baseUnit: 'Batang',
      stock: 80,
      minStock: 10,
      units: {
        create: [
          {
            name: 'Batang',
            conversionFactor: 1,
            buyPrice: 25000,
            sellPrice: 30000,
          },
          {
            name: 'Paket (20 Batang)',
            conversionFactor: 20,
            buyPrice: 480000,
            sellPrice: 570000,
          },
        ],
      },
    },
  });

  console.log('✅ 5 produk berhasil dibuat dengan unit masing-masing');

  // 4. Buat transaksi contoh
  console.log('\n💰 Membuat transaksi contoh...');
  const transaction = await prisma.transaction.create({
    data: {
      invoiceNo: 'INV-20231215-001',
      subtotal: 230000,
      discount: 5000,
      total: 225000,
      cash: 250000,
      change: 25000,
      cashierId: cashier.id,
      notes: 'Transaksi contoh',
      items: {
        create: [
          {
            productId: semen.id,
            unitName: 'Sak',
            quantity: 2,
            priceAtTime: 65000,
            subtotal: 130000,
          },
          {
            productId: cat.id,
            unitName: 'Kaleng 5kg',
            quantity: 1,
            priceAtTime: 95000,
            subtotal: 95000,
          },
        ],
      },
    },
  });

  // Update stock
  await prisma.product.update({
    where: { id: semen.id },
    data: { stock: { decrement: 2 } },
  });
  await prisma.product.update({
    where: { id: cat.id },
    data: { stock: { decrement: 1 } },
  });

  console.log('✅ Transaksi contoh berhasil dibuat');

  console.log('\n✨ Seeding selesai!');
  console.log('\n📊 Ringkasan:');
  console.log('   - 2 Users (1 Admin, 1 Kasir)');
  console.log('   - 5 Kategori');
  console.log('   - 5 Produk dengan 10 unit penjualan');
  console.log('   - 1 Transaksi contoh');
  console.log('\n🔐 Login Credentials:');
  console.log('   Admin: username=admin, password=admin123');
  console.log('   Kasir: username=kasir, password=kasir123');
}

main()
  .catch((e) => {
    console.error('❌ Error saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });