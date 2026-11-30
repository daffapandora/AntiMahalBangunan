# DIAGRAM_ICONIX_MERMAID.md

Kumpulan kode **Mermaid bersih siap impor ke Draw.io** (*Arrange → Insert → Advanced → Mermaid...*) untuk seluruh diagram **BAB IV Skripsi TB. AntiMahal Bangunan** (**Gambar 4.1 s.d. Gambar 4.24**, sinkron **UC-01 s.d. UC-07** sesuai *Use Case Driven Object Modeling with UML*, Rosenberg & Stephens, 2007).

### Panduan Singkat Impor ke Draw.io
1. Buka **draw.io** (web atau desktop), pilih **Arrange → Insert → Advanced → Mermaid...**.
2. Tempel salah satu blok kode di bawah, lalu klik **Insert** (Draw.io akan mengubahnya menjadi bentuk native yang dapat digeser dan disesuaikan tipografinya).
3. Khusus **Robustness Diagram (Gambar 4.9–4.15)** di Draw.io: setelah diimpor, Anda dapat mengganti ikon bentuk *Boundary*, *Control*, dan *Entity* memakai pustaka bawaan Draw.io (**More Shapes → UML → UML 2.5**: `Actor`, `Boundary Object`, `Control Object`, `Entity Object`) agar simbol grafisnya persis seperti buku Rosenberg & Stephens (2007).

---

## 1. Model Domain Awal — Initial Domain Model (Subbab 4.1.2)

### Gambar 4.1 — Model Domain Awal

```mermaid
classDiagram
    class Kategori
    class Barang
    class Satuan
    class Supplier
    class User
    class FakturJual
    class PurchaseOrder
    class PenerimaanBarang

    Kategori o-- Barang
    Satuan -- Barang
    Barang -- FakturJual
    User -- FakturJual
    User -- PurchaseOrder
    User -- PenerimaanBarang
    Supplier -- PurchaseOrder
    Supplier -- PenerimaanBarang
    PurchaseOrder -- PenerimaanBarang
```

---

## 2. Peta Navigasi GUI Storyboard (Subbab 4.1.3 — 6 Layar Individu: Gambar 4.2 s.d. 4.7)

> Untuk gambar wireframe layar penuh siap pasang di naskah skripsi, gunakan berkas **`images/fig_4_7_gui_storyboard.png`**. Kode berikut adalah peta alur navigasi antar-layar untuk Draw.io.

### Peta Navigasi Ringkas 6 Layar Utama (Referensi Gambar 4.2 s.d. 4.7)

```mermaid
flowchart LR
    L1[LayarLogin] -->|Kasir| L2[LayarPOSKasir]
    L2 -->|Bayar| L3[DialogKonfirmasiBayar]
    L3 -->|Selesai| L4[StrukFakturView]
    L1 -->|Manager / Admin| L5[FormMasterBarang dan Satuan]
    L1 -->|Manager / Admin| L6[FormPurchaseOrder]
    L6 --> L7[FormPenerimaanBarang]
    L7 --> L8[FormFakturBeli]
    L1 -->|Gudang| L7
    L1 -->|Gudang| L9[FormMutasiStok]
```

---

## 3. Use Case Diagram (Subbab 4.1.4)

### Gambar 4.8 — Use Case Diagram TB. AntiMahal Bangunan (UC-01 s.d. UC-07)

```mermaid
flowchart LR
    Manager([Manager])
    Admin([Admin])
    Kasir([Kasir])
    Gudang([Petugas Gudang])

    subgraph Sistem[Sistem Informasi TB. AntiMahal Bangunan]
        UC01([UC-01 Autentikasi Pengguna dan RBAC])
        UC02([UC-02 Kelola Master Data dan Satuan])
        UC03([UC-03 Transaksi Penjualan Kasir POS])
        UC04([UC-04 Penerbitan Purchase Order])
        UC05([UC-05 Penerimaan Barang Pemasok GRN])
        UC06([UC-06 Pencocokan Faktur Beli])
        UC07([UC-07 Mutasi Stok Antarlokasi])
    end

    Manager --- UC01
    Manager --- UC02
    Manager --- UC03
    Manager --- UC04
    Manager --- UC05
    Manager --- UC06
    Manager --- UC07

    Admin --- UC01
    Admin --- UC02
    Admin --- UC03
    Admin --- UC04
    Admin --- UC05
    Admin --- UC06
    Admin --- UC07

    UC01 --- Kasir
    UC03 --- Kasir

    UC01 --- Gudang
    UC05 --- Gudang
    UC07 --- Gudang
```

---

## 4. Robustness Diagrams (Subbab 4.3.1 — UC-01 s.d. UC-07)

### Gambar 4.9 — Robustness Diagram UC-01: Autentikasi Pengguna dan Otorisasi RBAC

```mermaid
flowchart LR
    Pengguna([Pengguna])

    B1[LayarLogin]
    B2[HalamanDashboardPeran]
    B3[HalamanForbidden403]

    C1((Cek Batas Login))
    C2((Verifikasi Kredensial))
    C3((Terbitkan Token JWT))
    C4((Catat Log Audit))
    C5((Verifikasi Peran Rute))

    E1[(User)]
    E2[(RefreshToken)]
    E3[(AuditLog)]

    Pengguna --> B1
    Pengguna --> B2
    Pengguna --> B3
    B1 --> C1
    C1 --> C2
    C2 <--> E1
    C2 --> C3
    C3 --> E2
    C3 --> C4
    C4 --> E3
    C3 --> B2
    B2 --> C5

    C1 -.->|Terkunci brute-force| B1
    C2 -.->|Kredensial salah atau nonaktif| B1
    C5 -.->|Peran ditolak| B3
```

### Gambar 4.10 — Robustness Diagram UC-02: Pengelolaan Master Data dan Konversi Satuan

```mermaid
flowchart LR
    Admin([Admin / Manager])

    B1[FormMasterBarang]
    B2[FormMasterSatuan]

    C1((Validasi Input Master))
    C2((Cek Duplikasi))
    C3((Simpan Master dan Stok Awal))
    C4((Catat Log Audit))

    E1[(Barang)]
    E2[(Kategori)]
    E3[(Satuan)]
    E4[(StokBarang)]
    E5[(Supplier)]
    E6[(AuditLog)]

    Admin --> B1
    Admin --> B2
    B1 --> C1
    B2 --> C1
    C1 --> C2
    C2 <--> E1
    C2 <--> E3
    C2 --> C3
    C3 --> E1
    C3 --> E2
    C3 --> E3
    C3 --> E4
    C3 --> E5
    C3 --> C4
    C4 --> E6
    C3 --> B1

    C1 -.->|Konversi atau harga tidak valid| B1
    C2 -.->|Nama atau kode duplikat| B2
```

### Gambar 4.11 — Robustness Diagram UC-03: Transaksi Penjualan Kasir (POS)

```mermaid
flowchart LR
    Kasir([Kasir])

    B1[LayarPOSKasir]
    B2[DialogKonfirmasiBayar]
    B3[StrukFakturView]

    C1((Verifikasi Sesi dan Peran))
    C2((Hitung Konversi Satuan))
    C3((Validasi Total dan Bayar))
    C4((Cek Stok Toko))
    C5((Eksekusi Checkout Atomik))
    C6((Evaluasi Stok Minimum))

    E1[(Barang)]
    E2[(Satuan)]
    E3[(StokBarang)]
    E4[(Customer)]
    E5[(NomorDokumen)]
    E6[(FakturJual)]
    E7[(FakturJualDetail)]

    Kasir --> B1
    Kasir --> B2
    Kasir --> B3
    B1 --> C1
    B1 --> C2
    C2 <--> E1
    C2 <--> E2
    B2 --> C3
    C3 --> C4
    C4 <--> E3
    C4 --> C5
    C5 --> E4
    C5 --> E5
    C5 --> E3
    C5 --> E6
    C5 --> E7
    C5 --> C6
    C6 <--> E1
    C6 --> B3

    C3 -.->|Keranjang kosong atau tunai kurang| B2
    C4 -.->|Stok Toko kurang lalu rollback| B1
```

### Gambar 4.12 — Robustness Diagram UC-04: Penerbitan Purchase Order (PO)

```mermaid
flowchart LR
    Admin([Admin / Manager])
    B1[FormPurchaseOrder]

    C1((Verifikasi Sesi dan Periode))
    C2((Validasi Item PO))
    C3((Terbitkan Nomor PO))
    C4((Simpan Purchase Order))

    E1[(Supplier)]
    E2[(Barang)]
    E3[(NomorDokumen)]
    E4[(PurchaseOrder)]
    E5[(PurchaseOrderDetail)]

    Admin --> B1
    B1 --> C1
    C1 --> C2
    C2 <--> E1
    C2 <--> E2
    C2 --> C3
    C3 --> E3
    C3 --> C4
    C4 --> E4
    C4 --> E5
    C4 --> B1

    C2 -.->|Supplier kosong atau qty tidak valid| B1
```

### Gambar 4.13 — Robustness Diagram UC-05: Penerimaan Barang Pemasok (GRN)

```mermaid
flowchart LR
    Gudang([Petugas Gudang])
    B1[FormPenerimaanBarang]

    C1((Verifikasi Sesi dan Periode))
    C2((Validasi Item dan PO))
    C3((Hitung Konversi Beli))
    C4((Catat GRN dan Tambah Gudang))
    C5((Perbarui Status PO))

    E1[(Supplier)]
    E2[(PurchaseOrder)]
    E3[(PurchaseOrderDetail)]
    E4[(Barang)]
    E5[(Satuan)]
    E6[(NomorDokumen)]
    E7[(PenerimaanBarang)]
    E8[(PenerimaanBarangDetail)]
    E9[(StokBarang)]

    Gudang --> B1
    B1 --> C1
    C1 --> C2
    C2 <--> E1
    C2 <--> E2
    C2 <--> E4
    C2 --> C3
    C3 <--> E5
    C3 --> C4
    C4 --> E6
    C4 --> E7
    C4 --> E8
    C4 --> E9
    C4 --> C5
    C5 --> E3
    C5 --> E2
    C5 --> B1

    C2 -.->|PO tidak ditemukan atau item kosong| B1
```

### Gambar 4.14 — Robustness Diagram UC-06: Pencocokan dan Pencatatan Faktur Beli

```mermaid
flowchart LR
    Admin([Admin / Manager])
    B1[FormFakturBeli]

    C1((Verifikasi Sesi dan Periode))
    C2((Ambil Rincian GRN))
    C3((Cocokkan Total GRN dan Faktur))
    C4((Simpan Faktur Beli))

    E1[(Supplier)]
    E2[(PenerimaanBarang)]
    E3[(PenerimaanBarangDetail)]
    E4[(NomorDokumen)]
    E5[(FakturBeli)]

    Admin --> B1
    B1 --> C1
    C1 --> C2
    C2 <--> E2
    C2 <--> E3
    C2 --> C3
    C3 --> C4
    C4 --> E1
    C4 --> E4
    C4 --> E5
    C4 --> B1

    C3 -.->|Selisih nominal atau GRN invalid| B1
```

### Gambar 4.15 — Robustness Diagram UC-07: Mutasi Stok Antarlokasi

```mermaid
flowchart LR
    Gudang([Petugas Gudang])
    B1[FormMutasiStok]

    C1((Verifikasi Sesi dan Periode))
    C2((Validasi Arah dan Stok Sumber))
    C3((Eksekusi Transfer Atomik))
    C4((Catat Log Audit))

    E1[(Barang)]
    E2[(StokBarang)]
    E3[(NomorDokumen)]
    E4[(MutasiAntarBarang)]
    E5[(AuditLog)]

    Gudang --> B1
    B1 --> C1
    C1 --> C2
    C2 <--> E1
    C2 <--> E2
    C2 --> C3
    C3 --> E3
    C3 --> E2
    C3 --> E4
    C3 --> C4
    C4 --> E5
    C3 --> B1

    C2 -.->|Lokasi sama atau stok asal kurang| B1
```

---

## 5. Model Domain Terbarukan — Updated Domain Model (Subbab 4.3.2)

### Gambar 4.16 — Model Domain Terbarukan

```mermaid
classDiagram
    class User {
        Int id
        String loginId
        String namaLogin
        AksesLevel aksesLevel
        Boolean status
    }

    class Kategori {
        Int id
        String kode
        String nama
        Boolean status
    }

    class Satuan {
        Int id
        String kode
        String nama
        Decimal konversi
        Boolean status
    }

    class Barang {
        Int id
        String kode
        String nama
        Decimal hargaBeli
        Decimal het
        Decimal minStok
        String barcode
    }

    class StokBarang {
        <<discovered>>
        Int id
        Int barangId
        LokasiStok lokasi
        Decimal stok
    }

    class Customer {
        <<discovered>>
        Int id
        String kode
        String nama
        JenisHarga jenisHarga
    }

    class Supplier {
        Int id
        String kode
        String nama
        Int top
        Boolean status
    }

    class NomorDokumen {
        <<discovered>>
        Int id
        String tipe
        String bulan
        Int lastNumber
    }

    class FakturJual {
        Int id
        String nomor
        DateTime tanggal
        Decimal subtotal
        Decimal diskon
        Decimal total
        TipeBayarFJ tipeBayar
        StatusBayar statusBayar
    }

    class FakturJualDetail {
        <<discovered>>
        Int id
        Int fjId
        Int barangId
        Int satuanId
        Decimal qty
        Decimal harga
        Decimal total
        String keterangan
    }

    class PurchaseOrder {
        Int id
        String nomor
        DateTime tanggal
        Decimal subtotal
        Decimal total
        StatusPO status
    }

    class PurchaseOrderDetail {
        <<discovered>>
        Int id
        Int poId
        Int barangId
        Int satuanId
        Decimal qty
        Decimal qtyDiterima
        Decimal harga
    }

    class PenerimaanBarang {
        Int id
        String nomor
        DateTime tanggal
        Int poId
        Int supplierId
    }

    class PenerimaanBarangDetail {
        <<discovered>>
        Int id
        Int grnId
        Int barangId
        Int satuanId
        Decimal qty
        Decimal harga
        Decimal total
    }

    class FakturBeli {
        <<discovered>>
        Int id
        String nomor
        DateTime tanggal
        Int grnId
        Int supplierId
        Decimal subtotal
        Decimal total
        StatusBayar statusBayar
    }

    class MutasiAntarBarang {
        <<discovered>>
        Int id
        String nomor
        DateTime tanggal
        Int brgAsalId
        Int brgTujuanId
        Decimal qtyKeluar
        Decimal qtyMasuk
        String gudang
    }

    Kategori "1" -- "0..*" Barang
    Satuan "1" -- "0..*" Barang
    Barang "1" *-- "2" StokBarang
    User "1" -- "0..*" FakturJual
    Customer "1" -- "0..*" FakturJual
    FakturJual "1" *-- "1..*" FakturJualDetail
    Barang "1" -- "0..*" FakturJualDetail
    Barang "1" -- "0..*" MutasiAntarBarang
    Supplier "1" -- "0..*" PurchaseOrder
    PurchaseOrder "1" *-- "1..*" PurchaseOrderDetail
    PurchaseOrder "0..1" -- "0..*" PenerimaanBarang
    PenerimaanBarang "1" *-- "1..*" PenerimaanBarangDetail
    PenerimaanBarang "0..1" -- "0..*" FakturBeli
```

---

## 6. Sequence Diagrams Terpadu (Subbab 4.5.1 — UC-01 s.d. UC-07)

### Gambar 4.17 — Sequence Diagram UC-01: Autentikasi Pengguna dan Otorisasi RBAC

```mermaid
sequenceDiagram
    autonumber
    actor Pengguna
    participant LayarLogin
    participant AuthRoute
    participant User
    participant RefreshToken
    participant AuditLog

    Pengguna->>+LayarLogin: Input loginId dan kata sandi
    LayarLogin->>+AuthRoute: POST /api/auth/login(loginId, password)
    AuthRoute->>AuthRoute: checkBruteForce(loginId)
    alt Akun terkunci (5 kali gagal)
        AuthRoute->>AuditLog: createAuditLog(LOGIN_BLOCKED)
        AuthRoute-->>LayarLogin: HTTP 401 Terlalu banyak percobaan login
        LayarLogin-->>Pengguna: Tampilkan pesan akun terkunci
    else Tidak terkunci
        AuthRoute->>+User: findUnique(loginId)
        User-->>-AuthRoute: data User
        AuthRoute->>AuthRoute: verifyPassword(password, passwordHash)
        alt User tidak ditemukan atau password salah
            AuthRoute->>AuditLog: recordFailedLogin() dan createAuditLog(LOGIN_FAILED)
            AuthRoute-->>LayarLogin: HTTP 401 Login ID atau password salah
            LayarLogin-->>Pengguna: Tampilkan pesan gagal login
        else Kredensial valid dan akun aktif
            AuthRoute->>+RefreshToken: generateRefreshToken(userId)
            RefreshToken-->>-AuthRoute: refreshToken
            AuthRoute->>AuditLog: createAuditLog(LOGIN_SUCCESS)
            AuthRoute-->>-LayarLogin: Set HTTP-Only JWT Cookie dan redirect peran
            LayarLogin-->>-Pengguna: Tampilkan HalamanDashboardPeran
        end
    end
```

### Gambar 4.18 — Sequence Diagram UC-02: Pengelolaan Master Data dan Konversi Satuan

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    participant FormMasterBarang
    participant ProductsRoute
    participant Satuan
    participant Barang
    participant StokBarang

    Admin->>+FormMasterBarang: Isi data barang, satuan, konversi, harga, minStok
    FormMasterBarang->>+ProductsRoute: POST /api/products atau /api/master/satuan
    ProductsRoute->>ProductsRoute: hasPermission(MANAGE_MASTER) dan validasi input
    alt Konversi <= 0 atau hargaBeli <= 0 atau duplikat
        ProductsRoute-->>FormMasterBarang: HTTP 400 Pesan penolakan validasi
        FormMasterBarang-->>Admin: Tampilkan peringatan input tidak valid
    else Input master valid
        ProductsRoute->>+Satuan: findFirst / create(kode, nama, konversi)
        Satuan-->>-ProductsRoute: satuanId
        ProductsRoute->>+Barang: create(kode, nama, satuanId, hargaBeli, het, minStok)
        Barang-->>-ProductsRoute: barangId
        ProductsRoute->>+StokBarang: upsert(barangId, lokasi="Toko", stokAwal)
        StokBarang-->>-ProductsRoute: saldo awal tersimpan
        ProductsRoute-->>-FormMasterBarang: HTTP 201 { success: true }
        FormMasterBarang-->>-Admin: Segarkan daftar katalog barang
    end
```

### Gambar 4.19 — Sequence Diagram UC-03: Transaksi Penjualan Kasir POS Terpadu

```mermaid
sequenceDiagram
    autonumber
    actor Kasir
    participant LayarPOSKasir
    participant CheckoutRoute
    participant NomorDokumen
    participant StokBarang
    participant FakturJual

    Kasir->>+LayarPOSKasir: Pilih barang, satuan, qty, dan konfirmasi bayar
    LayarPOSKasir->>+CheckoutRoute: POST /api/pos/checkout(items, paymentType, cash)
    CheckoutRoute->>CheckoutRoute: validateCheckoutTotals() dan validateCashPayment()
    alt Keranjang kosong atau tunai kurang
        CheckoutRoute-->>LayarPOSKasir: HTTP 400 Pesan penolakan pembayaran
        LayarPOSKasir-->>Kasir: Tampilkan peringatan pada DialogKonfirmasiBayar
    else Pembayaran valid
        CheckoutRoute->>+NomorDokumen: generateNomor("FJ", now)
        NomorDokumen-->>-CheckoutRoute: FJ/MMYY/XXXXX
        Note over CheckoutRoute,FakturJual: Transaksi atomik prisma.$transaction
        CheckoutRoute->>+StokBarang: findMany(barang dan stokBarang lokasi Toko)
        StokBarang-->>-CheckoutRoute: saldo stok aktual
        CheckoutRoute->>CheckoutRoute: validateStoreStockAvailability(items, "Toko")
        alt Stok lokasi Toko tidak mencukupi
            CheckoutRoute->>CheckoutRoute: throw Error dan ROLLBACK
            CheckoutRoute-->>LayarPOSKasir: HTTP 400 Stok Toko kurang + saran Mutasi Stok
            LayarPOSKasir-->>Kasir: Tampilkan peringatan stok Toko kurang
        else Stok lokasi Toko mencukupi
            CheckoutRoute->>+FakturJual: create FakturJual dan FakturJualDetail (snapshot)
            FakturJual-->>-CheckoutRoute: faktur tersimpan
            CheckoutRoute->>+StokBarang: update(lokasi="Toko", decrement qty * konversi)
            StokBarang-->>-CheckoutRoute: stok Toko terpotong
            CheckoutRoute->>CheckoutRoute: evaluateMinStockAlert(sisaToko, minStok)
            CheckoutRoute-->>-LayarPOSKasir: HTTP 200 { invoiceNo, lowStockAlerts }
            LayarPOSKasir-->>-Kasir: Tampilkan StrukFakturView
        end
    end
```

### Gambar 4.20 — Sequence Diagram UC-04: Penerbitan Purchase Order (PO)

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    participant FormPurchaseOrder
    participant PORoute
    participant NomorDokumen
    participant Barang
    participant PurchaseOrder

    Admin->>+FormPurchaseOrder: Pilih supplier, daftar barang, qty, dan harga beli
    FormPurchaseOrder->>+PORoute: POST /api/pembelian/po(supplierId, items)
    PORoute->>PORoute: hasPermission(MANAGE_PO) dan assertCurrentPeriodOpen()
    alt Supplier kosong atau qty <= 0 atau periode Closed
        PORoute-->>FormPurchaseOrder: HTTP 400 Data PO tidak valid
        FormPurchaseOrder-->>Admin: Tampilkan pesan kesalahan
    else Validasi PO lolos
        PORoute->>+NomorDokumen: generateNomor("PO", now)
        NomorDokumen-->>-PORoute: PO/MMYY/XXXXX
        PORoute->>+Barang: findMany(barang aktif)
        Barang-->>-PORoute: daftar barang
        PORoute->>+PurchaseOrder: create PurchaseOrder(status="Baru") + details
        PurchaseOrder-->>-PORoute: PO tersimpan
        PORoute-->>-FormPurchaseOrder: HTTP 201 { success: true, id }
        FormPurchaseOrder-->>-Admin: Tampilkan konfirmasi PO terbit
    end
```

### Gambar 4.21 — Sequence Diagram UC-05: Penerimaan Barang Pemasok (GRN)

```mermaid
sequenceDiagram
    autonumber
    actor PetugasGudang as Petugas Gudang
    participant FormPenerimaanBarang
    participant GRNRoute
    participant NomorDokumen
    participant PenerimaanBarang
    participant StokBarang
    participant PurchaseOrder

    PetugasGudang->>+FormPenerimaanBarang: Pilih PO, verifikasi muatan dan no. surat jalan
    FormPenerimaanBarang->>+GRNRoute: POST /api/pembelian/grn(poId, items, keterangan)
    GRNRoute->>GRNRoute: hasPermission(MANAGE_PENERIMAAN) dan validasi item
    alt Item kosong atau PO tidak ditemukan
        GRNRoute-->>FormPenerimaanBarang: HTTP 400 Pesan galat penerimaan
        FormPenerimaanBarang-->>PetugasGudang: Tampilkan peringatan
    else Validasi GRN lolos
        GRNRoute->>+NomorDokumen: generateNomor("GRN", now)
        NomorDokumen-->>-GRNRoute: GRN/MMYY/XXXXX
        GRNRoute->>GRNRoute: calculateGrnWarehouseIncrement(qty, satuan.konversi)
        GRNRoute->>+PenerimaanBarang: create PenerimaanBarang + details
        PenerimaanBarang-->>-GRNRoute: GRN tersimpan
        GRNRoute->>+StokBarang: upsert(lokasi="Gudang", increment qtyDasar)
        StokBarang-->>-GRNRoute: stok Gudang bertambah
        GRNRoute->>+PurchaseOrder: increment qtyDiterima dan resolvePurchaseOrderStatus()
        PurchaseOrder-->>-GRNRoute: status PO diperbarui
        GRNRoute-->>-FormPenerimaanBarang: HTTP 201 { success: true, id }
        FormPenerimaanBarang-->>-PetugasGudang: Tampilkan GRN dan status PO terbaru
    end
```

### Gambar 4.22 — Sequence Diagram UC-06: Pencocokan dan Pencatatan Faktur Beli

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    participant FormFakturBeli
    participant FakturBeliRoute
    participant NomorDokumen
    participant PenerimaanBarang
    participant FakturBeli

    Admin->>+FormFakturBeli: Pilih GRN terverifikasi dan nominal tagihan pemasok
    FormFakturBeli->>+FakturBeliRoute: POST /api/pembelian/faktur-beli(grnId, subtotal)
    FakturBeliRoute->>+PenerimaanBarang: findUnique(grnId) dan hitung grnTotal
    PenerimaanBarang-->>-FakturBeliRoute: grnTotal dan supplierId
    FakturBeliRoute->>FakturBeliRoute: validateFakturBeliMatch(grnTotal, inputSubtotal)
    alt GRN tidak ditemukan atau selisih nominal > Rp 0,05
        FakturBeliRoute-->>FormFakturBeli: HTTP 400 Nominal faktur tidak cocok dengan GRN
        FormFakturBeli-->>Admin: Tampilkan peringatan selisih nominal
    else Nominal faktur cocok dengan GRN
        FakturBeliRoute->>+NomorDokumen: generateNomor("FB", now)
        NomorDokumen-->>-FakturBeliRoute: FB/MMYY/XXXXX
        FakturBeliRoute->>+FakturBeli: create FakturBeli(grnId, total, statusBayar="Belum")
        FakturBeli-->>-FakturBeliRoute: faktur beli tersimpan
        FakturBeliRoute-->>-FormFakturBeli: HTTP 201 { success: true, id }
        FormFakturBeli-->>-Admin: Tampilkan daftar faktur beli terbaru
    end
```

### Gambar 4.23 — Sequence Diagram UC-07: Mutasi Stok Antarlokasi

```mermaid
sequenceDiagram
    autonumber
    actor PetugasGudang as Petugas Gudang
    participant FormMutasiStok
    participant MutasiRoute
    participant NomorDokumen
    participant StokBarang
    participant MutasiAntarBarang

    PetugasGudang->>+FormMutasiStok: Pilih barang, arah transfer, dan kuantitas
    FormMutasiStok->>+MutasiRoute: POST /api/gudang/mutasi(barangId, lokasiAsal, lokasiTujuan, qty)
    Note over MutasiRoute,MutasiAntarBarang: Transaksi atomik prisma.$transaction
    MutasiRoute->>+StokBarang: findUnique(barangId, lokasiAsal)
    StokBarang-->>-MutasiRoute: availableSourceStock
    MutasiRoute->>MutasiRoute: validateStockTransfer(asal, tujuan, qty, sourceStock)
    alt Lokasi sama atau stok asal kurang
        MutasiRoute->>MutasiRoute: throw Error dan ROLLBACK
        MutasiRoute-->>FormMutasiStok: HTTP 400 Stok lokasi asal tidak mencukupi
        FormMutasiStok-->>PetugasGudang: Tampilkan peringatan gagal transfer
    else Validasi transfer lolos
        MutasiRoute->>+NomorDokumen: generateNomor("MAB", now)
        NomorDokumen-->>-MutasiRoute: MAB/MMYY/XXXXX
        MutasiRoute->>+StokBarang: decrement(lokasiAsal) dan increment(lokasiTujuan)
        StokBarang-->>-MutasiRoute: saldo diperbarui
        MutasiRoute->>+MutasiAntarBarang: create MutasiAntarBarang(nomor, qtyKeluar, qtyMasuk, arah)
        MutasiAntarBarang-->>-MutasiRoute: mutasi tercatat
        MutasiRoute-->>-FormMutasiStok: HTTP 201 { success: true, nomor }
        FormMutasiStok-->>-PetugasGudang: Tampilkan konfirmasi dan riwayat mutasi
    end
```

---

## 7. Class Diagram Terperinci (Subbab 4.5.2)

### Gambar 4.24 — Class Diagram Terperinci Sistem TB. AntiMahal Bangunan

```mermaid
classDiagram
    class User {
        +Int id
        +String loginId
        +String namaLogin
        +String passwordHash
        +AksesLevel aksesLevel
        +Boolean status
        +authenticateUser(loginId, password) LoginResult
        +hasPermission(permission) Boolean
        +generateAccessToken() String
    }

    class Kategori {
        +Int id
        +String kode
        +String nama
        +Boolean status
        +create() Kategori
        +update() Kategori
    }

    class Satuan {
        +Int id
        +String kode
        +String nama
        +Decimal konversi
        +Boolean status
        +calculateBaseQuantity(qty) Decimal
    }

    class Barang {
        +Int id
        +String kode
        +String nama
        +Int kategoriId
        +Int satuanId
        +Decimal hargaBeli
        +Decimal het
        +Decimal minStok
        +String barcode
        +evaluateMinStockAlert(stokToko) LowStockAlert
    }

    class StokBarang {
        +Int id
        +Int barangId
        +LokasiStok lokasi
        +Decimal stok
        +DateTime updatedAt
        +validateStoreStockAvailability(required) Boolean
        +decrement(qtyDasar) void
        +increment(qtyDasar) void
    }

    class Customer {
        +Int id
        +String kode
        +String nama
        +JenisHarga jenisHarga
        +findOrCreateUmum() Customer
    }

    class NomorDokumen {
        +Int id
        +String tipe
        +String bulan
        +Int lastNumber
        +generateNomor(tipe, tanggal) String
        +formatDocumentNumber(tipe, tanggal, seq) String
    }

    class FakturJual {
        +Int id
        +String nomor
        +DateTime tanggal
        +Int customerId
        +Decimal subtotal
        +Decimal diskon
        +Decimal total
        +TipeBayarFJ tipeBayar
        +StatusBayar statusBayar
        +validateCheckoutTotals() Boolean
        +validateCashPayment() Decimal
        +createAtomicCheckout() FakturJual
    }

    class FakturJualDetail {
        +Int id
        +Int fjId
        +Int barangId
        +Int satuanId
        +Decimal qty
        +Decimal harga
        +Decimal total
        +String keterangan
        +recordSnapshot() FakturJualDetail
    }

    class MutasiAntarBarang {
        +Int id
        +String nomor
        +DateTime tanggal
        +Int brgAsalId
        +Int brgTujuanId
        +Decimal qtyKeluar
        +Decimal qtyMasuk
        +String gudang
        +validateStockTransfer() Boolean
        +executeAtomicTransfer() MutasiAntarBarang
    }

    class Supplier {
        +Int id
        +String kode
        +String nama
        +Int top
        +Boolean status
        +listActive() Supplier[]
    }

    class PurchaseOrder {
        +Int id
        +String nomor
        +DateTime tanggal
        +Int supplierId
        +Decimal total
        +StatusPO status
        +createPO() PurchaseOrder
        +resolvePurchaseOrderStatus() StatusPO
    }

    class PurchaseOrderDetail {
        +Int id
        +Int poId
        +Int barangId
        +Int satuanId
        +Decimal qty
        +Decimal qtyDiterima
        +Decimal harga
        +incrementReceived(qty) void
    }

    class PenerimaanBarang {
        +Int id
        +String nomor
        +DateTime tanggal
        +Int poId
        +Int supplierId
        +calculateGrnWarehouseIncrement(qty, conv) Decimal
        +recordGRNAtomic() PenerimaanBarang
    }

    class FakturBeli {
        +Int id
        +String nomor
        +DateTime tanggal
        +Int grnId
        +Int supplierId
        +Decimal total
        +StatusBayar statusBayar
        +validateFakturBeliMatch(grnTotal, invTotal) Decimal
        +createInvoice() FakturBeli
    }

    Kategori "1" -- "0..*" Barang : mengelompokkan
    Satuan "1" -- "0..*" Barang : satuan_dasar
    Barang "1" *-- "2" StokBarang : lokasi_Toko_Gudang
    User "1" -- "0..*" FakturJual : mencatat
    Customer "1" -- "0..*" FakturJual : bertransaksi
    FakturJual "1" *-- "1..*" FakturJualDetail : memuat
    Barang "1" -- "0..*" FakturJualDetail : dibeli_pada
    Barang "1" -- "0..*" MutasiAntarBarang : dipindahkan
    Supplier "1" -- "0..*" PurchaseOrder : dipesan_ke
    PurchaseOrder "1" *-- "1..*" PurchaseOrderDetail : merinci
    PurchaseOrder "0..1" -- "0..*" PenerimaanBarang : direalisasikan
    PenerimaanBarang "0..1" -- "0..*" FakturBeli : ditagihkan
```
