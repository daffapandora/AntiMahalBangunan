# LOGIN ACCESS GUIDE - Anti Mahal Bangunan

## Security Policy
- Credentials are never stored in plaintext inside repository files.
- Initial passwords must be provided via environment variable or generated during setup.
- All generated/default passwords must be rotated immediately after first login.

## User Accounts

### 1. SUPER ADMIN (Full Access)
Can access all modules: Dashboard, Inventory, Transactions, Reports, Users, Settings.

Login:
- Username: superadmin
- Password: set during bootstrap (not stored in git)

### 2. INVENTORY MANAGER (Inventory Only)
Can access inventory modules only.

Login:
- Username: inventory
- Password: set by manager/admin through user management

### 3. CASHIER (POS Only)
Can access cashier POS modules only.

Login:
- Username: kasir1
- Password: set by manager/admin through user management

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

1. Buka: http://localhost:3000/login
2. Pilih mode login:
   - **Admin** untuk SUPER_ADMIN atau INVENTORY_MANAGER
   - **Kasir** untuk CASHIER
3. Masukkan username dan password sesuai di atas
4. Klik Login

---

## ⚙️ Technical Details

### Database Schema
- Role enum aktif di schema: Manager, Admin, Kasir, Gudang

### Permissions System
Fungsi helper di lib/permissions.ts:
- hasPermission() - Check permission per role
- hasAnyPermission() - Check at least one permission
- hasAllPermissions() - Check all required permissions

### Features
- `inventory`, `products`, `categories` - Inventory features
- `pos`, `cashier` - POS features
- Other features - Only for SUPER_ADMIN

---

Last updated: 28 Maret 2026
