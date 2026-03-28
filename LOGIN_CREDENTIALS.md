# LOGIN CREDENTIALS - Anti Mahal Bangunan

## 🔐 User Accounts

### 1. SUPER ADMIN (Full Access)
**Dapat mengakses semua fitur:**
- ✅ Dashboard
- ✅ Inventory Management
- ✅ Transactions & Reports
- ✅ User Management
- ✅ Settings

**Login:**
- Username: `superadmin`
- Password: `admin123`

---

### 2. INVENTORY MANAGER (Inventory Only)
**Hanya dapat mengakses:**
- ✅ Inventory Management (Produk, Kategori, Stok)
- ❌ Transactions & Reports (TIDAK BISA)
- ❌ User Management (TIDAK BISA)
- ❌ Settings (TIDAK BISA)

**Login:**
- Username: `inventory`
- Password: `inventory123`

---

### 3. CASHIER (POS Only)
**Hanya dapat mengakses:**
- ✅ POS/Kasir untuk transaksi penjualan
- ❌ Admin Panel (TIDAK BISA)

**Login:**
- Username: `kasir1`
- Password: `kasir123`

---

## 📋 Role Hierarchy

```
SUPER_ADMIN (Full Access)
    ├── Dashboard
    ├── Inventory
    ├── Transactions
    ├── Reports
    ├── Users
    └── Settings

ADMIN_INVENTORY (Inventory Only)
    └── Inventory
        ├── Products
        ├── Categories
        └── Stock Management

CASHIER (POS Only)
    └── Point of Sale (Kasir)
```

---

## 🚀 Cara Login

1. Buka: `http://localhost:3000/login`
2. Pilih mode login:
   - **Admin** untuk SUPER_ADMIN atau INVENTORY_MANAGER
   - **Kasir** untuk CASHIER
3. Masukkan username dan password sesuai di atas
4. Klik Login

---

## ⚙️ Technical Details

### Database Schema
- Role enum di database: `SUPER_ADMIN`, `ADMIN_INVENTORY`, `CASHIER`, `ADMIN`
- `ADMIN` = legacy role, diperlakukan sama dengan `SUPER_ADMIN`

### Permissions System
Fungsi helper di `lib/auth.ts`:
- `isAdmin()` - Check if user is any admin type
- `isSuperAdmin()` - Check if user is super admin
- `canManageInventory()` - Check if user can manage inventory
- `hasPermission(user, feature)` - Check permission for specific feature

### Features
- `inventory`, `products`, `categories` - Inventory features
- `pos`, `cashier` - POS features
- Other features - Only for SUPER_ADMIN

---

Created: 15 Desember 2025
