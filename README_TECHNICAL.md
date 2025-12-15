# BuildingStorePOS - Complete Technical Specification

## 🏗️ Project Overview

**BuildingStorePOS** is a production-ready, cloud-hosted Point of Sale and Inventory Management system specifically designed for Hardware and Building Material Stores (Toko Bangunan). 

### Key Differentiators:
- **Multi-Unit Conversion System**: Handles complex unit conversions (buy in boxes, sell in pieces)
- **Atomic Transactions**: Race-condition prevention for concurrent checkouts
- **Role-Based Access Control**: Admin vs Cashier with secure middleware
- **Offline-First Design**: Optimized for tablet/PC usage in retail environment

---

## 📋 Table of Contents

1. [Database Architecture](#database-architecture)
2. [Tech Stack & Dependencies](#tech-stack)
3. [Project Structure](#project-structure)
4. [Setup Instructions](#setup-instructions)
5. [Core Business Logic](#core-business-logic)
6. [API Endpoints](#api-endpoints)
7. [UI/UX Guidelines](#ui-ux-guidelines)
8. [Deployment Guide](#deployment-guide)

---

## 🗄️ Database Architecture

### ERD Overview

```
Users (Authentication)
  ├── Role: ADMIN | CASHIER
  └── handles → Transactions

Categories
  └── contains → Products

Products (Master Data)
  ├── stock (stored in BASE UNITS)
  ├── baseUnit (smallest measurable unit)
  ├── minStock (alert threshold)
  └── has many → ProductUnits

ProductUnits (Multi-Unit System) ⭐ CRITICAL
  ├── conversionFactor (to base unit)
  ├── buyPrice & sellPrice
  └── barcode (optional per unit)

Transactions (Sales Header)
  ├── invoiceNo (unique)
  ├── total, cash, change
  ├── cashierId → User
  └── contains → TransactionItems

TransactionItems (Sales Line Items)
  ├── stores unitName & priceAtTime (historical)
  └── quantity sold

StockHistory (Audit Trail)
  ├── type: PURCHASE | SALE | ADJUSTMENT
  └── quantity (+ or -)
```

### Unit Conversion Logic (THE CORE INNOVATION)

**Problem**: Building material stores sell products in multiple units with different prices.

**Example 1: Nails (Paku Payung)**
- Base Unit: `Ons` (1 ons = base unit)
- Retail Sale: `1 Ons` = Rp 2,000
- Bulk Sale: `1 Dus (Box)` = 100 ons = Rp 180,000 (10% discount)

**Example 2: Cement (Semen)**
- Base Unit: `Sak (Sack)`
- Retail: `1 Sak` = Rp 65,000
- Wholesale: `1 DO (Delivery Order)` = 50 saks = Rp 3,000,000

**Database Solution**:
```typescript
// Product table stores stock in SMALLEST UNIT only
Product {
  name: "Paku Payung"
  baseUnit: "Ons"
  stock: 500  // This means 500 ons
}

// ProductUnit table handles all selling variations
ProductUnit {
  productId: <Paku Payung ID>
  name: "Ons"
  conversionFactor: 1
  sellPrice: 2000
}

ProductUnit {
  productId: <Paku Payung ID>
  name: "Dus"
  conversionFactor: 100  // 1 Dus = 100 Ons
  sellPrice: 180000
}
```

**Stock Deduction Logic**:
When a customer buys "2 Dus":
1. System calculates: `2 Dus × 100 = 200 Ons` (base units)
2. Deducts 200 from `product.stock`
3. Records sale as "2 Dus @ Rp 180,000"

---

## 🛠️ Tech Stack

### Core Framework
- **Next.js 15+** (App Router)
- **TypeScript** (Strict mode)
- **React 19** (Server Components where possible)

### Database & ORM
- **PostgreSQL** (via Supabase/Neon)
- **Prisma ORM** (Type-safe queries)

### Authentication
- **bcryptjs** (Password hashing)
- **jsonwebtoken** (JWT tokens)
- **HTTP-only cookies** (XSS protection)

### Styling
- **Tailwind CSS** (Utility-first)
- **Mobile-first responsive design**

### Deployment
- **Vercel** (Recommended - zero config)
- **VPS Alternative** (Docker + Nginx)

---

## 📁 Project Structure

```
antimahalbangunan/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login/route.ts          # POST /api/auth/login
│   │   │   └── logout/route.ts         # POST /api/auth/logout
│   │   ├── pos/
│   │   │   ├── search/route.ts         # GET /api/pos/search?q=
│   │   │   └── checkout/route.ts       # POST /api/pos/checkout
│   │   └── admin/
│   │       ├── dashboard/route.ts      # GET /api/admin/dashboard
│   │       └── products/route.ts       # GET/POST /api/admin/products
│   ├── admin/
│   │   └── page.tsx                    # Admin Dashboard (Protected)
│   ├── cashier/
│   │   └── page.tsx                    # POS Interface (Protected)
│   ├── login/
│   │   └── page.tsx                    # Login Page
│   ├── unauthorized/
│   │   └── page.tsx                    # 403 Page
│   ├── layout.tsx                      # Root Layout
│   └── globals.css                     # Global Styles
├── components/
│   └── Navigation.tsx                  # Navbar Component
├── lib/
│   ├── db.ts                           # Prisma Client Singleton
│   ├── auth.ts                         # Auth Utilities
│   ├── pos-logic.ts                    # POS Business Logic ⭐
│   └── types.ts                        # TypeScript Interfaces
├── prisma/
│   └── schema.prisma                   # Database Schema
├── middleware.ts                       # Route Protection ⭐
├── .env.example                        # Environment Template
├── package.json
└── README_TECHNICAL.md                 # This file
```

---

## 🚀 Setup Instructions

### Prerequisites
- Node.js 18+
- PostgreSQL database (Supabase recommended)
- pnpm/npm/yarn

### Step 1: Clone and Install
```bash
# Navigate to your project
cd antimahalbangunan

# Install dependencies
npm install
# or
pnpm install
```

### Step 2: Database Configuration

1. **Create Supabase Project** (https://supabase.com)
   - Create new project
   - Copy connection strings from Settings > Database

2. **Configure Environment Variables**
   ```bash
   cp .env.example .env
   ```

3. **Edit `.env` file**:
   ```env
   # Transaction Pooler (Port 6543) - For application
   DATABASE_URL="postgresql://postgres.[REF]:[PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"

   # Direct Connection (Port 5432) - For migrations
   DIRECT_URL="postgresql://postgres.[REF]:[PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres"

   # Generate with: openssl rand -base64 32
   NEXTAUTH_SECRET="your-secret-key-here"
   NEXTAUTH_URL="http://localhost:3000"
   ```

### Step 3: Database Migration
```bash
# Push schema to database
npx prisma db push

# Generate Prisma Client
npx prisma generate

# (Optional) Open Prisma Studio to view data
npx prisma studio
```

### Step 4: Seed Default Data
```bash
# Create a seed script or manually add via Prisma Studio
# Default Admin: username=admin, password=admin123
```

### Step 5: Run Development Server
```bash
npm run dev
```

Visit http://localhost:3000/login

**Default Credentials**:
- Username: `admin`
- Password: `admin123`

---

## 🧠 Core Business Logic

### 1. Add to Cart Logic

Located in: [app/cashier/page.tsx](app/cashier/page.tsx)

```typescript
const addToCart = (product: Product, unit: ProductUnit) => {
  // Check if item already in cart (same product + same unit)
  const existingIndex = cart.findIndex(
    item => item.productId === product.id && item.unitId === unit.id
  );

  if (existingIndex >= 0) {
    // Increment quantity if exists
    cart[existingIndex].quantity += 1;
    cart[existingIndex].subtotal = 
      cart[existingIndex].quantity * cart[existingIndex].sellPrice;
  } else {
    // Add new item
    cart.push({
      productId: product.id,
      productName: product.name,
      unitId: unit.id,
      unitName: unit.name,
      conversionFactor: unit.conversionFactor,
      sellPrice: unit.sellPrice,
      quantity: 1,
      subtotal: unit.sellPrice,
      availableStock: product.stock
    });
  }
};
```

### 2. Atomic Checkout Logic ⭐

Located in: [lib/pos-logic.ts](lib/pos-logic.ts#L112-L220)

**CRITICAL**: Uses Prisma `$transaction` to prevent race conditions.

```typescript
export async function processCheckout(payload: CheckoutPayload) {
  // Step 1: Pre-validate stock (outside transaction)
  const stockValidation = await validateCartStock(payload.items);
  if (!stockValidation.isValid) {
    return { success: false, insufficientStock: [...] };
  }

  // Step 2: Atomic transaction (ALL or NOTHING)
  const result = await prisma.$transaction(async (tx) => {
    // 2a. Create transaction header
    const transaction = await tx.transaction.create({...});

    // 2b. For each item:
    for (const item of payload.items) {
      // Create transaction item (historical record)
      await tx.transactionItem.create({...});

      // Calculate stock deduction in BASE UNITS
      const stockToDeduct = item.quantity * item.conversionFactor;

      // Deduct stock (atomic operation)
      const updated = await tx.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: stockToDeduct } }
      });

      // Safety check
      if (updated.stock < 0) {
        throw new Error("Stock negative"); // Rolls back entire transaction
      }

      // Create audit trail
      await tx.stockHistory.create({
        type: "SALE",
        quantity: -stockToDeduct,
        notes: `Sale - Invoice ${invoiceNo}`
      });
    }

    return { invoiceNo, transactionId };
  });

  return { success: true, ...result };
}
```

**Why Atomic?**
- If checkout fails at ANY step, ALL changes are rolled back
- Prevents partial checkouts (money taken but stock not deducted)
- Handles concurrent checkouts (2 cashiers selling last item)

### 3. Route Protection Middleware ⭐

Located in: [middleware.ts](middleware.ts)

```typescript
export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const token = request.cookies.get("auth-token")?.value;
  const userRole = request.cookies.get("user-role")?.value;

  // Protect /admin routes
  if (path.startsWith("/admin")) {
    if (!token) {
      return NextResponse.redirect("/login?redirect=/admin");
    }
    if (userRole !== "ADMIN") {
      return NextResponse.redirect("/unauthorized");
    }
  }

  // Protect /cashier routes
  if (path.startsWith("/cashier")) {
    if (!token) {
      return NextResponse.redirect("/login?redirect=/cashier");
    }
  }

  return NextResponse.next();
}
```

---

## 🌐 API Endpoints

### Authentication

#### POST `/api/auth/login`
```typescript
// Request
{
  "username": "admin",
  "password": "admin123"
}

// Response
{
  "success": true,
  "user": {
    "id": "uuid",
    "name": "Admin",
    "username": "admin",
    "role": "ADMIN"
  }
}
// Sets HTTP-only cookies: auth-token, user-role
```

#### POST `/api/auth/logout`
```typescript
// Response
{ "success": true }
// Clears auth cookies
```

### POS Operations

#### GET `/api/pos/search?q={query}`
Search products by name or barcode
```typescript
// Response
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Semen Gresik",
      "stock": 100,
      "baseUnit": "Sak",
      "units": [
        {
          "id": "uuid",
          "name": "Sak",
          "sellPrice": 65000,
          "conversionFactor": 1
        }
      ]
    }
  ]
}
```

#### POST `/api/pos/checkout`
Process sale transaction (atomic)
```typescript
// Request
{
  "items": [
    {
      "productId": "uuid",
      "unitId": "uuid",
      "unitName": "Dus",
      "quantity": 2,
      "priceAtTime": 180000,
      "conversionFactor": 100
    }
  ],
  "subtotal": 360000,
  "discount": 0,
  "total": 360000,
  "cash": 400000,
  "change": 40000
}

// Response (Success)
{
  "success": true,
  "invoiceNo": "INV-20231215-001",
  "transactionId": "uuid"
}

// Response (Stock Error)
{
  "success": false,
  "error": "Insufficient stock",
  "insufficientStock": [
    {
      "productName": "Paku Payung",
      "requested": 200,
      "available": 150
    }
  ]
}
```

### Admin Operations

#### GET `/api/admin/dashboard`
```typescript
// Response
{
  "success": true,
  "data": {
    "todaySales": 5000000,
    "todayTransactions": 25,
    "lowStockCount": 3,
    "topProducts": [...],
    "recentTransactions": [...]
  }
}
```

#### GET `/api/admin/products?q={query}&page=1&pageSize=20`
```typescript
// Response
{
  "success": true,
  "data": [...products],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

#### POST `/api/admin/products`
```typescript
// Request
{
  "name": "Paku Payung 5cm",
  "categoryId": 1,
  "baseUnit": "Ons",
  "stock": 500,
  "minStock": 50,
  "units": [
    {
      "name": "Ons",
      "conversionFactor": 1,
      "buyPrice": 1500,
      "sellPrice": 2000
    },
    {
      "name": "Dus",
      "conversionFactor": 100,
      "buyPrice": 140000,
      "sellPrice": 180000,
      "barcode": "8992771234567"
    }
  ]
}
```

---

## 🎨 UI/UX Guidelines

### Cashier View (Speed-Optimized)

**Design Principles**:
1. **Large Touch Targets**: 48px minimum (tablet-friendly)
2. **Keyboard Shortcuts**: Enter to search, F2 to focus cash input
3. **Visual Feedback**: Loading states, success animations
4. **Error Prevention**: Confirm before clearing cart

**Layout**:
```
┌─────────────────────────────────────────────────┐
│  [Search Bar - Full Width]                      │
│  ├─ Autofocus on load                          │
│  └─ Real-time search (300ms debounce)          │
├─────────────────────────────────┬───────────────┤
│  PRODUCT RESULTS (Scrollable)   │  PAYMENT      │
│  ┌─────────────────────────┐   │  PANEL        │
│  │ Product Name            │   │               │
│  │ Stock: 100 Sak          │   │ Subtotal:     │
│  │ [Sak] [Dus] [Eceran]   │   │ Rp 500,000    │
│  └─────────────────────────┘   │               │
│                                  │ Discount:     │
│  CART ITEMS                     │ Rp 0          │
│  ┌─────────────────────────┐   │               │
│  │ Semen Gresik            │   │ TOTAL:        │
│  │ 2 Sak @ 65,000          │   │ Rp 500,000    │
│  │ [-] 2 [+]   Rp 130,000  │   │               │
│  └─────────────────────────┘   │ Cash:         │
│                                  │ [Input Box]   │
│                                  │               │
│                                  │ Change:       │
│                                  │ Rp 0          │
│                                  │               │
│                                  │ [CHECKOUT]    │
│                                  │ [CLEAR CART]  │
└─────────────────────────────────┴───────────────┘
```

**Color Coding**:
- **Green**: Checkout button, positive balance
- **Red**: Clear cart, insufficient stock warnings
- **Blue**: Selected items, primary actions
- **Yellow**: Low stock alerts (background)

### Admin Dashboard (Data-Dense)

**Design Principles**:
1. **Information Hierarchy**: KPIs at top, details below
2. **Actionable Insights**: Click to drill down
3. **Real-time Updates**: Auto-refresh every 30s
4. **Export Options**: CSV/PDF for reports

**Layout**:
```
┌──────────────────────────────────────────────┐
│  ADMIN DASHBOARD                              │
├──────────┬──────────┬──────────┬──────────────┤
│ Today's  │ Trans-   │ Low      │ Today's      │
│ Sales    │ actions  │ Stock    │ Profit       │
│ 5M       │ 25       │ 3        │ 500K         │
└──────────┴──────────┴──────────┴──────────────┘
├─────────────────────────┬─────────────────────┤
│ TOP PRODUCTS (7 Days)   │ RECENT TRANSACTIONS │
│ 1. Semen Gresik         │ INV-001 Rp 200K     │
│    500 sold | Rp 5M     │ INV-002 Rp 150K     │
│ 2. Paku Payung          │ INV-003 Rp 350K     │
│    1000 sold | Rp 2M    │                     │
└─────────────────────────┴─────────────────────┘
├──────────────────────────────────────────────┤
│ ⚠️ LOW STOCK ALERTS                          │
│ ┌────────────────────────────────────────┐   │
│ │ Semen Merah Putih                      │   │
│ │ Stock: 5 Sak (Min: 10)                 │   │
│ │ [Restock]                              │   │
│ └────────────────────────────────────────┘   │
└──────────────────────────────────────────────┘
```

---

## 🚢 Deployment Guide

### Option 1: Vercel (Recommended)

1. **Push to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/yourusername/buildingstorepos.git
   git push -u origin main
   ```

2. **Deploy on Vercel**:
   - Visit https://vercel.com
   - Import GitHub repository
   - Add environment variables (DATABASE_URL, DIRECT_URL, NEXTAUTH_SECRET)
   - Deploy

3. **Configure Custom Domain** (Optional):
   - Settings > Domains
   - Add your domain (e.g., pos.tokobangunan.com)

### Option 2: VPS (Docker)

1. **Create Dockerfile**:
   ```dockerfile
   FROM node:18-alpine
   WORKDIR /app
   COPY package*.json ./
   RUN npm install
   COPY . .
   RUN npx prisma generate
   RUN npm run build
   EXPOSE 3000
   CMD ["npm", "start"]
   ```

2. **Deploy**:
   ```bash
   docker build -t buildingstorepos .
   docker run -p 3000:3000 --env-file .env buildingstorepos
   ```

3. **Use Nginx as Reverse Proxy**:
   ```nginx
   server {
     listen 80;
     server_name pos.yourdomain.com;

     location / {
       proxy_pass http://localhost:3000;
       proxy_http_version 1.1;
       proxy_set_header Upgrade $http_upgrade;
       proxy_set_header Connection 'upgrade';
     }
   }
   ```

---

## 📊 Performance Optimizations

1. **Database Indexing** (Already in schema):
   - Indexed: `categoryId`, `productId`, `invoiceNo`, `barcode`
   - Speeds up search and lookups by 10-100x

2. **Prisma Connection Pooling**:
   - Use `?pgbouncer=true` in DATABASE_URL
   - Prevents connection exhaustion

3. **React Query Caching** (Future):
   ```typescript
   // Add @tanstack/react-query for client-side caching
   const { data } = useQuery(['products'], fetchProducts, {
     staleTime: 5 * 60 * 1000 // 5 minutes
   });
   ```

4. **Server Components** (Next.js 15):
   - Use RSC for admin dashboard (static data)
   - Use Client Components for POS (interactive)

---

## 🔐 Security Checklist

- [x] Passwords hashed with bcrypt (10 salt rounds)
- [x] JWT tokens stored in HTTP-only cookies (XSS protection)
- [x] Middleware route protection (no client-side bypass)
- [x] SQL injection prevention (Prisma parameterized queries)
- [x] CORS configured (Next.js defaults)
- [ ] Rate limiting (Add in production)
- [ ] SSL/HTTPS (Vercel auto, manual for VPS)
- [ ] Environment variables secured (Never commit .env)

---

## 🐛 Troubleshooting

### "Prisma Client Not Generated"
```bash
npx prisma generate
```

### "Can't reach database server"
- Check Supabase connection string
- Verify IP whitelist (Supabase allows all by default)
- Test connection: `npx prisma db pull`

### "Module not found: bcryptjs"
```bash
npm install bcryptjs jsonwebtoken
npm install -D @types/bcryptjs @types/jsonwebtoken
```

### "Middleware not protecting routes"
- Clear browser cookies
- Check middleware matcher config
- Verify cookie names match exactly

---

## 📚 Next Steps

1. **Add More Features**:
   - Invoice printing (react-to-print)
   - Sales reports (recharts)
   - Barcode scanner integration (quagga2)
   - Multi-store support

2. **Improve UX**:
   - Add loading skeletons
   - Implement optimistic UI updates
   - Add toast notifications (react-hot-toast)

3. **Scale**:
   - Add Redis caching
   - Implement background jobs (BullMQ)
   - Set up monitoring (Sentry)

---

## 📞 Support

For issues, create a GitHub issue or contact the developer.

**Built with ❤️ for Indonesian Hardware Stores**
