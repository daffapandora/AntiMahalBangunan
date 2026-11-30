# BUSINESS_RULES.md

## Scope
Dokumen ini merangkum delapan aturan bisnis definitif (BR-01 s.d. BR-08) yang diterapkan pada sistem informasi kasir, stok multi-satuan, dan pengadaan pemasok TB. AntiMahal Bangunan.

## BR-01. RBAC & Proteksi Akses
- `Manager`: akses penuh semua modul termasuk User Management, Settings Store, Laporan Keuangan, dan Tutup Buku.
- `Admin`: master data, transaksi operasional, pembelian, mutasi, dan laporan inventori (tanpa User Management, Laporan Keuangan, dan Tutup Buku).
- `Kasir`: POS Faktur Jual, Pelunasan Piutang, dan lihat stok.
- `Gudang`: Penerimaan Barang (GRN), Mutasi Stok Antarlokasi, Stok Opname, dan laporan inventori tanpa modul finansial/POS.
- Semua endpoint API memverifikasi peran dari token JWT sisi server (`access_token` HTTP-Only Cookie); `/admin/*` menolak `Kasir` dan `/cashier/*` menolak `Gudang` dengan halaman `403` (`app/forbidden.tsx`).

## BR-02. Konversi Multi-Satuan (BUoM)
- Seluruh persediaan disimpan pada satuan dasar terkecil (\textit{Base Unit of Measure}).
- Rasio konversi satuan wajib bernilai `> 0`; kuantitas mutasi dihitung dengan `qty * konversi` (`calculateBaseQuantity`).

## BR-03. Isolasi Lokasi Fisik Stok (`Toko` vs `Gudang`)
- Saldo fisik dipisahkan tegas pada tabel `stok_barang` dengan kunci unik komposit `(barang_id, lokasi)` untuk `Toko` dan `Gudang`.
- Penjualan POS hanya memotong lokasi `Toko`; penerimaan barang (GRN) hanya menambah lokasi `Gudang`; perpindahan antar lokasi wajib melalui modul Mutasi Stok Antarlokasi (`/api/gudang/mutasi`, `/admin/gudang/mutasi`).

## BR-04. Validasi Checkout POS
- Checkout ditolak jika keranjang kosong, nominal tunai kurang dari total tagihan, atau saldo `Toko` tidak mencukupi (meskipun stok `Gudang` masih tersedia).

## BR-05. Transaksi Atomik Basis Data
- Checkout kasir, penerimaan barang GRN, dan mutasi stok antarlokasi dieksekusi dalam satu blok `prisma.$transaction` (*all-or-nothing*).

## BR-06. Snapshot Historis Rincian Faktur
- `FakturJualDetail` menyimpan snapshot `harga`, `qty`, `satuanId`, `total`, dan catatan konversi pada kolom `keterangan` saat transaksi terjadi.

## BR-07. Penomoran Dokumen Terstandarisasi
- Nomor dokumen mengikuti format `KODE/MMYY/XXXXX` (`FJ`, `PO`, `GRN`, `FB`, `MAB`) dengan increment atomik per tipe per bulan pada tabel `nomor_dokumen`.

## BR-08. Pencocokan Pengadaan Pemasok (PO -> GRN -> Faktur Beli)
- GRN menambah stok lokasi `Gudang` sesuai hasil konversi satuan beli dan memperbarui status PO (`Baru`, `TerimaSebagian`, `TerimaSemua`).
- Pencatatan Faktur Beli memverifikasi kesesuaian nominal tagihan pemasok terhadap total GRN (`validateFakturBeliMatch`).
