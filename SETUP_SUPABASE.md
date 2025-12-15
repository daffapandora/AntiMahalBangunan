# Setup Guide - Anti Mahal Bangunan dengan Supabase

Panduan lengkap untuk menjalankan aplikasi POS toko bangunan ini menggunakan Supabase PostgreSQL.

## Prerequisites

1. **Node.js** versi 18 atau lebih baru
2. **Akun Supabase** (gratis) - [Daftar di sini](https://supabase.com)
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

### 3. Setup Supabase Database

#### A. Buat Project Supabase Baru

1. Buka [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Klik **"New Project"**
3. Isi detail project:
   - **Name**: AntiMahalBangunan
   - **Database Password**: Buat password yang kuat (SIMPAN PASSWORD INI!)
   - **Region**: Pilih **Southeast Asia (Singapore)** untuk performa terbaik
4. Klik **"Create new project"**
5. Tunggu 2-3 menit sampai project selesai dibuat

#### B. Dapatkan Connection String

1. Di dashboard project Supabase, klik **Settings** (icon gear) di sidebar kiri
2. Pilih **Database**
3. Scroll ke bawah ke bagian **"Connection string"**
4. Pilih tab **"URI"**
5. Copy connection string yang muncul
6. Ganti `[YOUR-PASSWORD]` dengan password database yang Anda buat tadi

Contoh connection string:
```
postgresql://postgres.abcdefghijklmnop:PASSWORD_ANDA@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true
```

### 4. Konfigurasi Environment Variables

Copy file `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Edit file `.env` dan paste connection string Supabase Anda:

```env
# Paste connection string dari Supabase (dengan password yang sudah diganti)
DATABASE_URL="postgresql://postgres.abcdefghijklmnop:PASSWORD_ANDA@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"

# Generate secret baru untuk production:
NEXTAUTH_SECRET="your-super-secret-key-min-32-karakter"

NEXTAUTH_URL="http://localhost:3000"
NODE_ENV="development"
```

**PENTING untuk Migrasi:**
Jika Anda akan menjalankan `prisma migrate`, gunakan **Direct Connection** (bukan Pooler):

1. Di Supabase Dashboard > Settings > Database
2. Cari bagian **"Connection string"**
3. Pilih tab **"URI"** tapi cari yang **Direct Connection** (biasanya di tab "Session mode")
4. Format: `postgresql://postgres.[REF]:[PASSWORD]@db.[REF].supabase.co:5432/postgres`

```env
# Untuk migrasi, gunakan Direct Connection:
DATABASE_URL="postgresql://postgres.abcdefghijklmnop:PASSWORD_ANDA@db.abcdefghijklmnop.supabase.co:5432/postgres"
```

Setelah migrasi selesai, ganti kembali dengan Pooler URL untuk development/production.

### 5. Generate Prisma Client & Migrate Database

```bash
# Generate Prisma Client
npx prisma generate

# Jalankan migrasi database (pastikan pakai Direct Connection URL)
npx prisma migrate dev --name init
```

**Jika ada error saat migrate:**
- Pastikan Anda menggunakan **Direct Connection URL** (port 5432), bukan Pooler URL (port 6543)
- Cek kembali password sudah benar
- Pastikan region sudah sesuai

### 6. Seed Database (Data Awal)

```bash
npx tsx scripts/seed.ts
```

Setelah seeding berhasil, Anda akan mendapat:
- ✅ **Admin**: username=`admin`, password=`admin123`
- ✅ **Kasir**: username=`kasir`, password=`kasir123`
- ✅ 5 Kategori produk
- ✅ 5 Produk contoh dengan unit penjualan
- ✅ 1 Transaksi contoh

### 7. Ganti ke Pooler URL (Opsional, Recommended)

Setelah migrasi dan seeding selesai, ganti `DATABASE_URL` di `.env` ke **Pooler URL** untuk performa lebih baik:

```env
# Untuk development & production, gunakan Pooler (port 6543)
DATABASE_URL="postgresql://postgres.abcdefghijklmnop:PASSWORD_ANDA@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
```

### 8. Jalankan Aplikasi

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

## 🔍 Verifikasi Database di Supabase

Untuk memastikan database sudah terisi:

1. Buka Supabase Dashboard
2. Klik **Table Editor** di sidebar
3. Anda akan melihat tabel-tabel:
   - `users`
   - `categories`
   - `products`
   - `product_units`
   - `transactions`
   - `transaction_items`
   - `stock_history`

## 🔐 Login Credentials

**Admin:**
- URL: [http://localhost:3000](http://localhost:3000)
- Pilih: **Admin**
- Username: `admin`
- Password: `admin123`

**Kasir:**
- URL: [http://localhost:3000](http://localhost:3000)
- Pilih: **Kasir**
- Username: `kasir`
- Password: `kasir123`

## 📱 Deploy ke Vercel (Production)

### 1. Push ke GitHub (sudah selesai)

### 2. Deploy di Vercel

1. Buka [https://vercel.com](https://vercel.com)
2. Login dengan GitHub
3. Klik **"Add New Project"**
4. Import repository `AntiMahalBangunan`
5. Di **Environment Variables**, tambahkan:
   ```
   DATABASE_URL = (paste Pooler URL dari Supabase)
   NEXTAUTH_SECRET = (random string yang sama dengan local)
   NEXTAUTH_URL = https://your-app.vercel.app
   NODE_ENV = production
   ```
6. Klik **Deploy**

### 3. Setup Database untuk Production

Setelah deploy berhasil:

```bash
# Connect ke production database
export DATABASE_URL="your-supabase-url"

# Run migrations
npx prisma migrate deploy

# Seed database
npx tsx scripts/seed.ts
```

## 🔧 Troubleshooting

### Error: "Can't reach database server"

**Solusi:**
- Cek connection string sudah benar
- Cek password tidak ada karakter special yang perlu di-encode
- Cek region sudah sesuai
- Pastikan project Supabase statusnya "Active"

### Error: "prepared statement already exists" (saat pakai Pooler)

**Solusi:**
Tambahkan `?pgbouncer=true` di akhir connection string:
```
DATABASE_URL="...?pgbouncer=true"
```

### Error: "relation does not exist" saat migrate

**Solusi:**
```bash
# Reset dan migrate ulang (hati-hati: ini akan hapus data)
npx prisma migrate reset
npx tsx scripts/seed.ts
```

### Error: Connection Timeout

**Solusi:**
- Cek internet connection
- Pastikan region Supabase dipilih yang terdekat (Singapore untuk Indonesia)
- Coba ganti dari Pooler ke Direct Connection atau sebaliknya

### Port 3000 Sudah Digunakan

**Solusi:**
```bash
PORT=3001 npm run dev
```

## 📊 Prisma Studio (Database GUI)

Untuk melihat dan mengedit data secara visual:

```bash
npx prisma studio
```

Buka [http://localhost:5555](http://localhost:5555)

## 🎯 Perbedaan Direct Connection vs Pooler

| Feature | Direct Connection | Connection Pooler |
|---------|-------------------|-------------------|
| Port | 5432 | 6543 |
| URL | `db.[ref].supabase.co` | `pooler.supabase.com` |
| Use Case | Migrations, Prisma Studio | Development, Production |
| Performa | Standard | Lebih cepat |
| Koneksi Limit | 60 | 200 |
| Parameter | - | `?pgbouncer=true` |

**Rekomendasi:**
- Gunakan **Direct Connection** untuk: Migrasi, Prisma Studio
- Gunakan **Pooler** untuk: Development, Production, API calls

## 💡 Tips

1. **Backup Password**: Simpan password database Supabase dengan aman
2. **Environment Variables**: Jangan commit file `.env` ke Git
3. **Free Tier Limits**: 
   - Supabase free tier: 500 MB database, 2 GB transfer/bulan
   - Cukup untuk testing dan small-scale production
4. **Monitoring**: Cek Supabase Dashboard untuk melihat usage dan logs
5. **Reset Password**: Jika lupa password database, reset di Settings > Database

## 📚 Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Prisma with Supabase](https://supabase.com/docs/guides/integrations/prisma)
- [Next.js Deployment](https://nextjs.org/docs/deployment)

## Support

Jika ada masalah:
1. Cek troubleshooting di atas
2. Buka issue di GitHub
3. Cek Supabase logs di Dashboard > Logs

## License

MIT License