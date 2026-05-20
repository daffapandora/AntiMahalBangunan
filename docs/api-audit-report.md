# API Audit Report — AntiMahal Bangunan

Generated: 2026-05-20

## ✅ API yang Sudah Ada

| Route | Method | Status | Catatan |
|---|---|---|---|
| `/api/auth/[...nextauth]` | GET/POST | ✅ Lengkap | NextAuth, login, session |
| `/api/admin/dashboard` | GET | ✅ Dibuat | Data real dari Prisma |
| `/api/admin/users` | GET/POST/PATCH/DELETE | ✅ Perlu audit | Cek apakah ada validasi role |

## ✅ API Baru yang Ditambahkan

| Route | Method | Status | Fungsi |
|---|---|---|---|
| `/api/admin/purchases` | GET, POST | ✅ Baru | List & buat Purchase Order |
| `/api/admin/purchases/[id]` | GET, PATCH | ✅ Baru | Detail & update status PO |
| `/api/admin/purchases/receive` | GET, POST | ✅ Baru | Penerimaan barang (GRN), update stok otomatis |
| `/api/admin/purchases/faktur-beli` | GET, POST | ✅ Baru | Faktur beli dari supplier |
| `/api/admin/pelunasan-hutang` | GET, POST | ✅ Baru | Catat & list pembayaran hutang ke supplier |
| `/api/admin/pelunasan-hutang/outstanding` | GET | ✅ Baru | Daftar hutang belum lunas |
| `/api/admin/pelunasan-piutang` | GET, POST | ✅ Baru | Catat & list penerimaan piutang |
| `/api/admin/pelunasan-piutang/outstanding` | GET | ✅ Baru | Daftar piutang belum lunas |
| `/api/admin/surat-jalan` | GET, POST | ✅ Baru | List & buat surat jalan |
| `/api/admin/surat-jalan/[id]/status` | PATCH | ✅ Baru | Update status pengiriman |

## ⚠️ Gap yang Masih Ada

| Route | Method | Status | Catatan |
|---|---|---|---|
| `/api/admin/inventory` | GET/POST | ⚠️ Belum audit | Perlu cek apakah sudah terhubung ke StokBarang |
| `/api/admin/transactions` | GET | ⚠️ Belum audit | Perlu cek apakah FakturJual sudah ter-filter by status |
| `/api/admin/stok-opname` | GET/POST | ❌ Belum ada | Schema ada (StokOpname), butuh API + UI |
| `/api/admin/kas-bank` | GET | ❌ Belum ada | Schema ada (KasBank, MutasiDana), butuh API |
| `/api/admin/cek-giro` | GET/POST | ❌ Belum ada | Schema CekGiro ada, belum ada API |
| `/api/admin/retur-jual` | GET/POST | ❌ Belum ada | Schema ReturJual ada, belum ada API |
| `/api/admin/retur-pembelian` | GET/POST | ❌ Belum ada | Schema ReturPembelian ada, belum ada API |
| `/api/admin/pengeluaran-biaya` | GET/POST | ❌ Belum ada | Schema PengeluaranBiaya ada, belum ada API |
| `/api/admin/laporan/margin` | GET | ❌ Belum ada | Belum ada laporan margin per produk |
| `/api/admin/laporan/arus-kas` | GET | ❌ Belum ada | Belum ada laporan arus kas |

## Schema yang Perlu Ditambahkan ke schema.prisma

Lihat file `prisma/schema_additions.prisma` untuk:
- Model `SuratJalan`
- Model `SuratJalanItem`
- Enum `StatusSuratJalan`

**Cara apply:**
1. Copy model dari `prisma/schema_additions.prisma` ke `prisma/schema.prisma`
2. Tambah `suratJalan SuratJalan[]` ke model `User` dan `FakturJual`
3. Jalankan: `npx prisma migrate dev --name add_surat_jalan`

## Rekomendasi Prioritas Selanjutnya

1. Apply schema SuratJalan ke Prisma
2. Bangun UI form buat PO baru (`app/admin/purchases/new`)
3. Bangun UI form catat pembayaran piutang (`app/admin/piutang/bayar`)
4. Bangun UI form catat pembayaran hutang (`app/admin/hutang/bayar`)
5. Bangun UI form buat surat jalan (`app/admin/surat-jalan/new`)
6. Modul stok opname
7. Laporan margin per produk
