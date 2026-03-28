# RBAC Matrix (Final)

## Roles
- Manager
- Admin
- Kasir
- Gudang

## Access Matrix

| Module / Capability | Manager | Admin | Kasir | Gudang |
|---|---|---|---|---|
| Dashboard | Yes | Yes | No | No |
| User Management | Yes | No | No | No |
| Master Data (CRUD) | Yes | Yes | No | No |
| Faktur Jual (POS) | Yes | Yes | Yes | No |
| Pelunasan Piutang | Yes | Yes | Yes | No |
| View Stock | Yes | Yes | Yes | Yes |
| Stok Opname | Yes | Yes | No | Yes |
| Mutasi Antar Barang | Yes | Yes | No | Yes |
| Penerimaan Barang | Yes | Yes | No | Yes |
| Pembelian (PO/GRN/Faktur Beli/Retur Beli) | Yes | Yes | No | No |
| Keuangan (mutasi dana, cek/giro, dll) | Yes | Yes | No | No |
| Laporan Inventory | Yes | Yes | No | Yes |
| Laporan Keuangan | Yes | No | No | No |
| Tutup Buku | Yes | No | No | No |

## Enforcement Points
- API level permission checks via `hasPermission()` and verified JWT claims.
- `/admin/*` server-side route guard forbids `Kasir`.
- `/cashier/*` server-side route guard forbids `Gudang`.
- Forbidden state rendered via app-level 403 page (`app/forbidden.tsx`).
