# BuildingStorePOS - Quick Start Guide

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Database
Copy `.env.example` to `.env` and add your Supabase credentials:
```env
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."
NEXTAUTH_SECRET="your-secret-here"
```

### 3. Setup Database
```bash
# Push schema to database
npx prisma db push

# Generate Prisma Client
npx prisma generate
```

### 4. Run Development Server
```bash
npm run dev
```

Visit: http://localhost:3000/login

Default credential tidak disimpan di repository.
Set akun awal melalui script bootstrap/seeding dan segera ganti password awal.

### 5. Run Production Mode
```bash
npm run serve:prod
```
Jangan gunakan `npm run dev` untuk akses pengguna real.

## 📁 Project Structure

```
├── app/
│   ├── api/              # API routes
│   ├── admin/            # Admin dashboard
│   ├── cashier/          # POS interface
│   └── login/            # Login page
├── lib/
│   ├── auth.ts           # Authentication logic
│   ├── pos-logic.ts      # POS business logic
│   └── types.ts          # TypeScript types
├── prisma/
│   └── schema.prisma     # Database schema
└── middleware.ts         # Route protection
```

## 🔑 Key Features

- ✅ Multi-unit conversion (buy in boxes, sell in pieces)
- ✅ Atomic checkout transactions (prevents race conditions)
- ✅ Role-based access control (Admin vs Cashier)
- ✅ Real-time stock tracking
- ✅ Low stock alerts
- ✅ Invoice generation

## 📖 Documentation

See [README_TECHNICAL.md](README_TECHNICAL.md) for complete technical specification.

## 🛠️ Tech Stack

- Next.js 15+ (App Router)
- TypeScript
- PostgreSQL (Supabase)
- Prisma ORM
- Tailwind CSS

## 📦 Required Packages

Already included in package.json:
- `@prisma/client` - Database ORM
- `bcryptjs` - Password hashing
- `jsonwebtoken` - JWT authentication
- `next` - React framework
- `tailwindcss` - Styling

## 🔧 Available Scripts

```bash
npm run dev        # Start development server
npm run build      # Build for production
npm run start      # Start production server
npm run lint       # Run ESLint
npx prisma studio  # Open database GUI
```

## 🚢 Deployment

### Vercel (Recommended)
1. Push to GitHub
2. Import project on Vercel
3. Add environment variables
4. Deploy

### VPS (Dengan HTTPS Otomatis via Caddy)
Untuk server VPS production di lokal (IP statis) maupun cloud, hindari menggunakan plain HTTP (Vulnerability terdeteksi). Jalankan server Next.js di backend dan proxy-kan dengan Caddy:

1. Build aplikasi: `npm run build`
2. Jalankan lokal via PM2: `pm2 start npm --name "erp" -- start`
3. Sesuaikan file konfigurasi `Caddyfile` di root project dengan IP/Domain Anda.
4. Jalankan Caddy server: `caddy start` (Pasti port 80 dan 443 terbuka).

---

For detailed documentation, see [README_TECHNICAL.md](README_TECHNICAL.md)

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
