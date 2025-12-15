# Setup Guide - Anti Mahal Bangunan

Panduan lengkap untuk menjalankan aplikasi POS toko bangunan ini.

## Prerequisites

1. **Node.js** versi 18 atau lebih baru
2. **PostgreSQL** database server
3. **npm** atau **yarn** package manager

## Langkah-langkah Setup

### 1. Clone Repository

```bash
git clone https://github.com/daffapandora/AntiMahalBangunan.git
cd AntiMahalBangunan
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Database

#### Buat Database PostgreSQL

```bash
# Masuk ke PostgreSQL
psql -U postgres

# Buat database baru
CREATE DATABASE antimahalbangunan;

# Keluar dari psql
\q
```

### 4. Konfigurasi Environment Variables

Copy file `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Edit file `.env` dan sesuaikan dengan konfigurasi Anda:

```env
# Sesuaikan dengan credential PostgreSQL Anda
DATABASE_URL="postgresql://postgres:password@localhost:5432/antimahalbangunan?schema=public"

# Generate secret baru untuk production:
# openssl rand -base64 32
NEXTAUTH_SECRET="ganti-dengan-random-string-yang-sangat-panjang"

NEXTAUTH_URL="http://localhost:3000"
NODE_ENV="development"
```

### 5. Generate Prisma Client & Migrate Database

```bash
# Generate Prisma Client
npx prisma generate

# Jalankan migrasi database
npx prisma migrate dev --name init
```

### 6. Seed Database (Data Awal)

Isi database dengan data awal (users, produk, kategori):

```bash
npx tsx scripts/seed.ts
```

Setelah seeding berhasil, Anda akan mendapat:
- **Admin**: username=`admin`, password=`admin123`
- **Kasir**: username=`kasir`, password=`kasir123`
- 5 Kategori produk
- 5 Produk contoh dengan unit penjualan
- 1 Transaksi contoh

### 7. Jalankan Aplikasi

#### Development Mode

```bash
npm run dev
```

Buka browser di [http://localhost:3000](http://localhost:3000)

#### Production Build

```bash
npm run build
npm start
```

## Akses Aplikasi

### Login Sebagai Admin
1. Buka [http://localhost:3000](http://localhost:3000)
2. Pilih **Admin**
3. Username: `admin`
4. Password: `admin123`
5. Akses: Dashboard admin, kelola produk, kelola user, laporan

### Login Sebagai Kasir
1. Buka [http://localhost:3000](http://localhost:3000)
2. Pilih **Kasir**
3. Username: `kasir`
4. Password: `kasir123`
5. Akses: Point of Sale (POS) untuk transaksi penjualan

## Troubleshooting

### Error: Database Connection Failed

**Solusi:**
- Pastikan PostgreSQL sudah running
- Cek credential di file `.env`
- Test koneksi: `psql -U postgres -d antimahalbangunan`

### Error: Prisma Client Not Generated

**Solusi:**
```bash
npx prisma generate
```

### Error: Migration Failed

**Solusi:**
```bash
# Reset database (HATI-HATI: ini akan menghapus semua data)
npx prisma migrate reset

# Lalu seed ulang
npx tsx scripts/seed.ts
```

### Port 3000 Sudah Digunakan

**Solusi:**
```bash
# Gunakan port lain
PORT=3001 npm run dev
```

## Prisma Studio (Database GUI)

Untuk melihat dan mengedit data secara visual:

```bash
npx prisma studio
```

Buka [http://localhost:5555](http://localhost:5555)

## Commands Berguna

```bash
# Lihat status migrasi
npx prisma migrate status

# Buat migrasi baru setelah ubah schema
npx prisma migrate dev --name nama_migrasi

# Format Prisma schema
npx prisma format

# Generate Prisma Client
npx prisma generate

# Reset database (development only)
npx prisma migrate reset
```

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Styling**: Tailwind CSS
- **Authentication**: JWT + bcrypt
- **UI Components**: Radix UI + Lucide Icons

## Struktur Project

```
AntiMahalBangunan/
├── app/
│   ├── admin/          # Halaman admin
│   ├── cashier/        # Halaman kasir (POS)
│   ├── api/            # API routes
│   └── login/          # Halaman login
├── components/         # Reusable components
├── lib/               # Utilities & helpers
├── prisma/            # Prisma schema & migrations
├── scripts/           # Scripts (seed, dll)
└── public/            # Static assets
```

## Fitur Utama

### Admin
- ✅ Kelola produk & kategori
- ✅ Kelola user (admin & kasir)
- ✅ Multi-unit penjualan per produk
- ✅ Konversi unit otomatis
- ✅ Laporan penjualan
- ✅ Manajemen stok

### Kasir
- ✅ Point of Sale (POS)
- ✅ Scan barcode
- ✅ Pencarian produk cepat
- ✅ Hitung kembalian otomatis
- ✅ Cetak struk
- ✅ History transaksi

## Support

Jika ada masalah atau pertanyaan:
1. Buka issue di GitHub
2. Cek dokumentasi di `README.md`
3. Lihat technical docs di `README_TECHNICAL.md`

## License

MIT License - Silakan gunakan untuk keperluan komersial atau personal.