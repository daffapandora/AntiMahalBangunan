# BUSINESS_RULES.md

## Scope
Dokumen ini merangkum aturan bisnis yang dipastikan/diterapkan ulang selama audit perbaikan bug dan RBAC.

## 1. RBAC Inti
- `Manager`: akses penuh semua modul.
- `Admin`: master data + transaksi + laporan inventory, tanpa user management.
- `Kasir`: POS Faktur Jual + Pelunasan Piutang + lihat stok.
- `Gudang`: Stok Opname + Mutasi Barang + Penerimaan Barang, tanpa modul finansial.

## 2. Proteksi Akses
- Semua endpoint API membaca role dari token terverifikasi server-side (`access_token` JWT claim).
- Akses route `/admin/*` ditolak untuk role `Kasir` dengan response Forbidden.
- Akses route `/cashier/*` ditolak untuk role `Gudang` dengan response Forbidden.
- Unauthorized tidak boleh menghasilkan blank page.

## 3. Aturan Nomor Dokumen
- Nomor dokumen transaksi penjualan harus format: `FJ/MMYY/XXXXX`.
- Increment bersifat atomik per tipe dokumen per bulan.

## 4. Aturan POS Faktur Jual
- Checkout ditolak jika cart kosong.
- Checkout ditolak jika stok tidak mencukupi.
- Setiap item checkout mengurangi stok lokasi `Toko`.
- Faktur jual selalu menyimpan snapshot qty/harga pada detail transaksi.

## 5. Customer Default Kasir
- Jika customer tidak dipilih, transaksi menggunakan customer umum (`kode = UMUM`).

## 6. Settings Store
- Konfigurasi store (nama, alamat, telepon, pajak, printer, dsb) disimpan persist ke file `data/app-settings.json`.
- Endpoint admin settings hanya boleh diakses role `Manager`.

## 7. Data Produk untuk POS/Inventory
- Endpoint produk menyajikan data terstandardisasi yang dipakai bersamaan oleh halaman Inventory dan Kasir.
- Stok produk dihitung dari akumulasi tabel `stok_barang`.
