# DIAGRAM_ICONIX_PLANTUML.md

Dokumentasi skrip PlantUML resmi dan tersinkronisasi penuh (**18 diagram inti UML**, UC-01 s.d. UC-07) untuk **BAB IV Skripsi TB. AntiMahal Bangunan** berdasarkan panduan *Use Case Driven Object Modeling with UML* (Rosenberg & Stephens, 2007).

Seluruh skrip menggunakan tata letak dan gaya UML akademik seragam (latar putih bersih, tanpa bayangan, garis siku-siku `linetype ortho` untuk Domain/Class Diagram, simbol panah asosiasi/generalisasi/`<<include>>` baku pada Use Case Diagram, kolom teratur Actor–Boundary–Control–Entity pada Robustness Diagram, dan `strictuml` bersih pada Sequence Diagram).

---

## 1. Initial Domain Model (Subbab 4.1.2 — Nama Kelas & Relasi Konseptual, Garis Siku-Siku)

### Gambar 4.1 — Model Domain Awal (`fig_4_6_initial_domain.png`)
```plantuml
@startuml fig_4_6_initial_domain
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam linetype ortho
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam classAttributeIconSize 0
skinparam nodesep 55
skinparam ranksep 60
skinparam class {
  BackgroundColor #FFFFFF
  BorderColor #000000
  ArrowColor #000000
}
hide circle
hide members

together {
  class Kategori
  class Satuan
  class Barang
}

together {
  class User
  class FakturJual
}

together {
  class Supplier
  class PurchaseOrder
  class PenerimaanBarang
}

Kategori "1" o-- "0..*" Barang : mengelompokkan
Satuan "1" -- "0..*" Barang : satuan dasar
Barang "1..*" -- "0..*" FakturJual : dijual pada
User "1" -- "0..*" FakturJual : mencatat
User "1" -- "0..*" PurchaseOrder : menerbitkan
User "1" -- "0..*" PenerimaanBarang : menerima
Supplier "1" -- "0..*" PurchaseOrder : dipesan ke
Supplier "1" -- "0..*" PenerimaanBarang : mengirim
PurchaseOrder "0..1" -- "0..*" PenerimaanBarang : direalisasikan
@enduml
```

---

## 2. Use Case Diagram Terpadu (UC-01 s.d. UC-07 — Subbab 4.1.4)

> **Catatan Simbol UML:**
> - **Association (`-->`)**: penghubung aktor dengan *use case* yang diinisiasi secara langsung.
> - **Generalisasi Aktor (`--|>`)**: `Manager` mewarisi seluruh hak akses `Admin`, dan `Admin` mewarisi hak operasional `Kasir` serta `Petugas Gudang` — sehingga tata letak tetap bersih tanpa garis bersilangan namun 100% setara dengan Tabel 4.3.
> - **`<<include>>` (`..>`)**: setiap *use case* operasional (`UC-02` s.d. `UC-07`) mewajibkan autentikasi & otorisasi (`UC-01`), dan pencocokan Faktur Beli (`UC-06`) mewajibkan referensi Penerimaan Barang (`UC-05`).

### Gambar 4.8 — Use Case Diagram (`fig_4_8_use_case_diagram.png`)
```plantuml
@startuml fig_4_8_use_case_diagram
left to right direction
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam actorStyle stickman
skinparam packageStyle rectangle
skinparam linetype polyline
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam nodesep 35
skinparam ranksep 65
skinparam actor {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam usecase {
  BackgroundColor #FFFFFF
  BorderColor #000000
  ArrowColor #000000
}
skinparam rectangle {
  BackgroundColor #FFFFFF
  BorderColor #000000
}

actor "Manager" as Manager
actor "Admin" as Admin
actor "Kasir" as Kasir
actor "Petugas Gudang" as Gudang

Manager --|> Admin
Admin --|> Kasir
Admin --|> Gudang

rectangle "Sistem Informasi TB. AntiMahal Bangunan" {
  usecase "UC-01: Autentikasi Pengguna\ndan Otorisasi RBAC" as UC01
  usecase "UC-02: Pengelolaan Master Data\ndan Konversi Satuan" as UC02
  usecase "UC-03: Transaksi Penjualan\nKasir (POS)" as UC03
  usecase "UC-04: Penerbitan Pesanan\nPembelian (PO)" as UC04
  usecase "UC-05: Penerimaan Barang\nPemasok (GRN)" as UC05
  usecase "UC-06: Pencocokan dan\nPencatatan Faktur Beli" as UC06
  usecase "UC-07: Mutasi Stok\nAntarlokasi" as UC07

  UC02 ..> UC01 : <<include>>
  UC03 ..> UC01 : <<include>>
  UC04 ..> UC01 : <<include>>
  UC05 ..> UC01 : <<include>>
  UC06 ..> UC01 : <<include>>
  UC07 ..> UC01 : <<include>>
  UC06 ..> UC05 : <<include>>
}

Kasir --> UC01
Kasir --> UC03

Gudang --> UC01
Gudang --> UC05
Gudang --> UC07

Admin --> UC02
Admin --> UC04
Admin --> UC06
@enduml
```

---

## 3. Robustness Diagrams (UC-01 s.d. UC-07 — Subbab 4.3.1, Kepatuhan 4 Aturan Sintaksis ICONIX)

> **Catatan Format PlantUML Robustness:**
> - Menggunakan `left to right direction`, `linetype polyline`, dan blok `together` agar kolom **Actor → Boundary → Control → Entity** tertata rapi dari kiri ke kanan.
> - Panah hitam solid (`-->`) menyatakan alur normal (*basic course*); panah merah putus-putus (`-[#C62828,dashed]->`) menyatakan alur alternatif (*alternate course*).
> - Mematuhi penuh **4 aturan emas ICONIX**: *Actor* hanya ke *Boundary*, *Boundary* hanya ke *Actor/Control*, *Entity* hanya ke *Control*, dan *Control* dapat ke *Boundary/Control/Entity*.

### Gambar 4.9 — Robustness Diagram UC-01 (`fig_4_9_rob_uc01.png`)
```plantuml
@startuml fig_4_9_rob_uc01
left to right direction
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam actorStyle stickman
skinparam linetype polyline
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam defaultTextAlignment center
skinparam nodesep 35
skinparam ranksep 60
skinparam actor {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam boundary {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam control {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam entity {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam arrowColor #000000

actor "Pengguna" as A

together {
  boundary "LayarLogin" as B1
  boundary "HalamanDashboardPeran" as B2
  boundary "HalamanForbidden403" as B3
}

together {
  control "CekBatasPercobaanLogin" as C1
  control "VerifikasiKredensialDanStatus" as C2
  control "TerbitkanTokenJWT" as C3
  control "CatatLogAudit" as C4
  control "VerifikasiPeranRute" as C5
}

together {
  entity "User" as E1
  entity "RefreshToken" as E2
  entity "AuditLog" as E3
}

A --> B1
A --> B2
A --> B3
B1 --> C1
C1 --> C2
C2 --> E1
C2 --> C3
C3 --> E2
C3 --> C4
C4 --> E3
C3 --> B2
B2 --> C5
C5 -[#C62828,dashed]-> B3 : [Peran tidak berwenang]
C2 -[#C62828,dashed]-> B1 : [Kredensial salah / akun nonaktif]
C1 -[#C62828,dashed]-> B1 : [Terkunci brute-force]
@enduml
```

### Gambar 4.10 — Robustness Diagram UC-02 (`fig_4_10_rob_uc02.png`)
```plantuml
@startuml fig_4_10_rob_uc02
left to right direction
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam actorStyle stickman
skinparam linetype polyline
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam defaultTextAlignment center
skinparam nodesep 35
skinparam ranksep 60
skinparam actor {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam boundary {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam control {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam entity {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam arrowColor #000000

actor "Admin / Manager" as A

together {
  boundary "FormMasterBarang" as B1
  boundary "FormMasterSatuan" as B2
}

together {
  control "ValidasiInputMaster" as C1
  control "CekDuplikasiNamaKode" as C2
  control "SimpanMasterDanStokAwal" as C3
  control "CatatLogAudit" as C4
}

together {
  entity "Barang" as E1
  entity "Kategori" as E2
  entity "Satuan" as E3
  entity "StokBarang" as E4
  entity "Supplier" as E5
  entity "AuditLog" as E6
}

A --> B1
A --> B2
B1 --> C1
B2 --> C1
C1 --> C2
C2 --> E1
C2 --> E3
C2 --> C3
C3 --> E1
C3 --> E2
C3 --> E3
C3 --> E4
C3 --> E5
C3 --> C4
C4 --> E6
C3 --> B1
C1 -[#C62828,dashed]-> B1 : [Konversi <= 0 / harga <= 0]
C2 -[#C62828,dashed]-> B2 : [Nama atau kode duplikat]
@enduml
```

### Gambar 4.11 — Robustness Diagram UC-03 (`fig_4_11_rob_uc03.png`)
```plantuml
@startuml fig_4_11_rob_uc03
left to right direction
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam actorStyle stickman
skinparam linetype polyline
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam defaultTextAlignment center
skinparam nodesep 35
skinparam ranksep 60
skinparam actor {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam boundary {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam control {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam entity {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam arrowColor #000000

actor "Kasir" as A

together {
  boundary "LayarPOSKasir" as B1
  boundary "DialogKonfirmasiBayar" as B2
  boundary "StrukFakturView" as B3
}

together {
  control "VerifikasiSesiDanPeran" as C1
  control "HitungKonversiSatuan" as C2
  control "ValidasiTotalDanPembayaran" as C3
  control "CekKetersediaanStokToko" as C4
  control "EksekusiCheckoutAtomik" as C5
  control "EvaluasiBatasStokMinimum" as C6
}

together {
  entity "Barang" as E1
  entity "Satuan" as E2
  entity "StokBarang" as E3
  entity "Customer" as E4
  entity "NomorDokumen" as E5
  entity "FakturJual" as E6
  entity "FakturJualDetail" as E7
}

A --> B1
A --> B2
A --> B3
B1 --> C1
C1 --> C2
C2 --> E1
C2 --> E2
B2 --> C3
C3 --> C4
C4 --> E3
C4 --> C5
C5 --> E4
C5 --> E5
C5 --> E3
C5 --> E6
C5 --> E7
C5 --> C6
C6 --> E1
C6 --> B3
C4 -[#C62828,dashed]-> B1 : [Stok Toko kurang / rollback]
C3 -[#C62828,dashed]-> B2 : [Keranjang kosong / uang kurang]
@enduml
```

### Gambar 4.12 — Robustness Diagram UC-04 (`fig_4_12_rob_uc04.png`)
```plantuml
@startuml fig_4_12_rob_uc04
left to right direction
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam actorStyle stickman
skinparam linetype polyline
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam defaultTextAlignment center
skinparam nodesep 35
skinparam ranksep 60
skinparam actor {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam boundary {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam control {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam entity {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam arrowColor #000000

actor "Admin / Manager" as A
boundary "FormPurchaseOrder" as B1

together {
  control "VerifikasiSesiDanPeriode" as C1
  control "ValidasiItemPO" as C2
  control "TerbitkanNomorPO" as C3
  control "SimpanPurchaseOrder" as C4
}

together {
  entity "Supplier" as E1
  entity "Barang" as E2
  entity "NomorDokumen" as E3
  entity "PurchaseOrder" as E4
  entity "PurchaseOrderDetail" as E5
}

A --> B1
B1 --> C1
C1 --> C2
C2 --> E1
C2 --> E2
C2 --> C3
C3 --> E3
C3 --> C4
C4 --> E4
C4 --> E5
C4 --> B1
C2 -[#C62828,dashed]-> B1 : [Supplier kosong / qty <= 0]
@enduml
```

### Gambar 4.13 — Robustness Diagram UC-05 (`fig_4_13_rob_uc05.png`)
```plantuml
@startuml fig_4_13_rob_uc05
left to right direction
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam actorStyle stickman
skinparam linetype polyline
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam defaultTextAlignment center
skinparam nodesep 35
skinparam ranksep 60
skinparam actor {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam boundary {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam control {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam entity {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam arrowColor #000000

actor "Petugas Gudang" as A
boundary "FormPenerimaanBarang" as B1

together {
  control "VerifikasiSesiDanPeriode" as C1
  control "ValidasiItemDanReferensiPO" as C2
  control "HitungKonversiSatuanBeli" as C3
  control "CatatGRNDanTambahStokGudang" as C4
  control "PerbaruiStatusPO" as C5
}

together {
  entity "Supplier" as E1
  entity "PurchaseOrder" as E2
  entity "PurchaseOrderDetail" as E3
  entity "Barang" as E4
  entity "Satuan" as E5
  entity "NomorDokumen" as E6
  entity "PenerimaanBarang" as E7
  entity "PenerimaanBarangDetail" as E8
  entity "StokBarang" as E9
}

A --> B1
B1 --> C1
C1 --> C2
C2 --> E1
C2 --> E2
C2 --> E4
C2 --> C3
C3 --> E5
C3 --> C4
C4 --> E6
C4 --> E7
C4 --> E8
C4 --> E9
C4 --> C5
C5 --> E3
C5 --> E2
C5 --> B1
C2 -[#C62828,dashed]-> B1 : [PO tidak ditemukan / item kosong]
@enduml
```

### Gambar 4.14 — Robustness Diagram UC-06 (`fig_4_14_rob_uc06.png`)
```plantuml
@startuml fig_4_14_rob_uc06
left to right direction
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam actorStyle stickman
skinparam linetype polyline
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam defaultTextAlignment center
skinparam nodesep 35
skinparam ranksep 60
skinparam actor {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam boundary {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam control {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam entity {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam arrowColor #000000

actor "Admin / Manager" as A
boundary "FormFakturBeli" as B1

together {
  control "VerifikasiSesiDanPeriode" as C1
  control "AmbilRincianGRN" as C2
  control "CocokkanTotalGRNDanFaktur" as C3
  control "SimpanFakturBeli" as C4
}

together {
  entity "Supplier" as E1
  entity "PenerimaanBarang" as E2
  entity "PenerimaanBarangDetail" as E3
  entity "NomorDokumen" as E4
  entity "FakturBeli" as E5
}

A --> B1
B1 --> C1
C1 --> C2
C2 --> E2
C2 --> E3
C2 --> C3
C3 --> C4
C4 --> E1
C4 --> E4
C4 --> E5
C4 --> B1
C3 -[#C62828,dashed]-> B1 : [Selisih tagihan / GRN tidak valid]
@enduml
```

### Gambar 4.15 — Robustness Diagram UC-07 (`fig_4_15_rob_uc07.png`)
```plantuml
@startuml fig_4_15_rob_uc07
left to right direction
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam actorStyle stickman
skinparam linetype polyline
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam defaultTextAlignment center
skinparam nodesep 35
skinparam ranksep 60
skinparam actor {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam boundary {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam control {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam entity {
  BackgroundColor #FFFFFF
  BorderColor #000000
}
skinparam arrowColor #000000

actor "Petugas Gudang" as A
boundary "FormMutasiStok" as B1

together {
  control "VerifikasiSesiDanPeriode" as C1
  control "ValidasiArahDanStokSumber" as C2
  control "EksekusiTransferAtomik" as C3
  control "CatatLogAudit" as C4
}

together {
  entity "Barang" as E1
  entity "StokBarang" as E2
  entity "NomorDokumen" as E3
  entity "MutasiAntarBarang" as E4
  entity "AuditLog" as E5
}

A --> B1
B1 --> C1
C1 --> C2
C2 --> E1
C2 --> E2
C2 --> C3
C3 --> E3
C3 --> E2
C3 --> E4
C3 --> C4
C4 --> E5
C3 --> B1
C2 -[#C62828,dashed]-> B1 : [Lokasi sama / stok asal tidak cukup]
@enduml
```

---

## 4. Updated Domain Model (Subbab 4.3.2 — Entitas Baru + Atribut + Enum, Tanpa Metode, Garis Siku-Siku)

### Gambar 4.16 — Updated Domain Model (`fig_4_16_updated_domain.png`)
```plantuml
@startuml fig_4_16_updated_domain
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam linetype ortho
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam classAttributeIconSize 0
skinparam nodesep 45
skinparam ranksep 55
skinparam class {
  BackgroundColor #FFFFFF
  BorderColor #000000
  ArrowColor #000000
}
hide circle
hide methods

together {
  enum AksesLevel <<Enum>> {
    Manager
    Admin
    Kasir
    Gudang
  }

  enum LokasiStok <<Enum>> {
    Toko
    Gudang
  }

  enum StatusPO <<Enum>> {
    Baru
    TerimaSebagian
    TerimaSemua
    Batal
    Tutup
  }

  enum StatusBayar <<Enum>> {
    Belum
    Sebagian
    Lunas
  }

  enum JenisHarga <<Enum>> {
    Normal
    Khusus
    Grosir
  }

  enum TipeBayarFJ <<Enum>> {
    Tunai
    Piutang
    BayarDitempat
    Debit
  }
}

together {
  class Kategori {
    id : Int
    kode : String
    nama : String
    status : Boolean
  }

  class Satuan {
    id : Int
    kode : String
    nama : String
    konversi : Decimal
    status : Boolean
  }

  class Barang {
    id : Int
    kode : String
    nama : String
    hargaBeli : Decimal
    het : Decimal
    minStok : Decimal
    barcode : String
  }

  class StokBarang <<discovered>> {
    id : Int
    barangId : Int
    lokasi : LokasiStok
    stok : Decimal
  }

  class MutasiAntarBarang <<discovered>> {
    id : Int
    nomor : String
    tanggal : Date
    brgAsalId : Int
    brgTujuanId : Int
    qtyKeluar : Decimal
    qtyMasuk : Decimal
    gudang : String
  }
}

together {
  class User {
    id : Int
    loginId : String
    namaLogin : String
    aksesLevel : AksesLevel
    status : Boolean
  }

  class Customer <<discovered>> {
    id : Int
    kode : String
    nama : String
    jenisHarga : JenisHarga
  }

  class NomorDokumen <<discovered>> {
    id : Int
    tipe : String
    bulan : String
    lastNumber : Int
  }

  class FakturJual {
    id : Int
    nomor : String
    tanggal : Date
    subtotal : Decimal
    diskon : Decimal
    total : Decimal
    tipeBayar : TipeBayarFJ
    statusBayar : StatusBayar
  }

  class FakturJualDetail <<discovered>> {
    id : Int
    fjId : Int
    barangId : Int
    satuanId : Int
    qty : Decimal
    harga : Decimal
    total : Decimal
    keterangan : String
  }
}

together {
  class Supplier {
    id : Int
    kode : String
    nama : String
    top : Int
    status : Boolean
  }

  class PurchaseOrder {
    id : Int
    nomor : String
    tanggal : Date
    subtotal : Decimal
    total : Decimal
    status : StatusPO
  }

  class PurchaseOrderDetail <<discovered>> {
    id : Int
    poId : Int
    barangId : Int
    satuanId : Int
    qty : Decimal
    qtyDiterima : Decimal
    harga : Decimal
  }

  class PenerimaanBarang {
    id : Int
    nomor : String
    tanggal : Date
    poId : Int
    supplierId : Int
  }

  class PenerimaanBarangDetail <<discovered>> {
    id : Int
    grnId : Int
    barangId : Int
    satuanId : Int
    qty : Decimal
    harga : Decimal
    total : Decimal
  }

  class FakturBeli <<discovered>> {
    id : Int
    nomor : String
    tanggal : Date
    grnId : Int
    supplierId : Int
    subtotal : Decimal
    total : Decimal
    statusBayar : StatusBayar
  }
}

Kategori "1" -- "0..*" Barang : mengelompokkan
Satuan "1" -- "0..*" Barang : satuan dasar
Barang "1" *-- "2" StokBarang : lokasi stok
Barang "1" -- "0..*" MutasiAntarBarang : dimutasi
User "1" -- "0..*" FakturJual : mencatat
Customer "1" -- "0..*" FakturJual : membeli
FakturJual "1" *-- "1..*" FakturJualDetail : memuat
Barang "1" -- "0..*" FakturJualDetail : terjual
User "1" -- "0..*" PurchaseOrder : menerbitkan
Supplier "1" -- "0..*" PurchaseOrder : dipesan ke
PurchaseOrder "1" *-- "1..*" PurchaseOrderDetail : merinci
Barang "1" -- "0..*" PurchaseOrderDetail : dipesan
User "1" -- "0..*" PenerimaanBarang : menerima
Supplier "1" -- "0..*" PenerimaanBarang : mengirim
PurchaseOrder "0..1" -- "0..*" PenerimaanBarang : direalisasikan
PenerimaanBarang "1" *-- "1..*" PenerimaanBarangDetail : merinci
Barang "1" -- "0..*" PenerimaanBarangDetail : diterima
Supplier "1" -- "0..*" FakturBeli : menagih
PenerimaanBarang "0..1" -- "0..*" FakturBeli : ditagihkan
@enduml
```

---

## 5. Sequence Diagrams Terpadu (UC-01 s.d. UC-07 — Subbab 4.5.1, `strictuml`)

### Gambar 4.17 — Sequence Diagram UC-01 Autentikasi Pengguna dan Otorisasi RBAC (`fig_4_17_seq_uc01.png`)
```plantuml
@startuml fig_4_17_seq_uc01
autonumber
skinparam style strictuml
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam responseMessageBelowArrow true
skinparam sequenceMessageAlign center
skinparam participantPadding 14
skinparam sequence {
  ArrowColor #000000
  LifeLineBorderColor #333333
  LifeLineBackgroundColor #FFFFFF
  ActorBorderColor #000000
  ActorBackgroundColor #FFFFFF
  BoundaryBorderColor #000000
  BoundaryBackgroundColor #FFFFFF
  ControlBorderColor #000000
  ControlBackgroundColor #FFFFFF
  EntityBorderColor #000000
  EntityBackgroundColor #FFFFFF
  GroupBorderColor #333333
  GroupBackgroundColor #F8FAFC
}

actor "Pengguna" as U
boundary "LayarLogin" as B1
boundary "HalamanDashboardPeran" as B2
boundary "HalamanForbidden403" as B3
control "AuthRoute / ProxyRBAC" as C
entity "User" as E1
entity "RefreshToken" as E2
entity "AuditLog" as E3

U -> B1 : Input loginId dan password
activate B1
B1 -> C : POST /api/auth/login(loginId, password)
activate C
C -> C : checkBruteForce(loginId)
alt Akun terkunci >= 5 gagal dalam 15 menit
  C -> E3 : createAuditLog(LOGIN_BLOCKED)
  C --> B1 : HTTP 401 Terlalu banyak percobaan login
  B1 --> U : Tampilkan pesan akun terkunci sementara
else Tidak terkunci
  C -> E1 : findUnique(loginId) & verifyPassword()
  alt User tidak ditemukan / nonaktif / password salah
    C -> E3 : recordFailedLogin() & createAuditLog(LOGIN_FAILED)
    C --> B1 : HTTP 401 Login ID atau password salah
    B1 --> U : Tampilkan pesan gagal autentikasi
  else Kredensial valid dan akun aktif
    C -> E2 : generateRefreshToken(userId)
    C -> E3 : createAuditLog(LOGIN_SUCCESS)
    C --> B1 : Set HTTP-Only JWT Cookie dan rute awal peran
    B1 --> U : Arahkan ke HalamanDashboardPeran
  end
end
deactivate C
deactivate B1

U -> B2 : Akses rute aplikasi terlindungi
activate B2
B2 -> C : proxy.ts / canAccessRoute(aksesLevel, pathname)
activate C
alt Peran tidak memiliki izin pada rute
  C --> B3 : Redirect /forbidden (HTTP 403)
  activate B3
  B3 --> U : Tampilkan pesan akses ditolak
  deactivate B3
else Peran berwenang
  C --> B2 : Izinkan akses halaman dan API
  B2 --> U : Tampilkan modul operasional sesuai peran
end
deactivate C
deactivate B2
@enduml
```

### Gambar 4.18 — Sequence Diagram UC-02 Pengelolaan Master Data Barang dan Konversi Satuan (`fig_4_18_seq_uc02.png`)
```plantuml
@startuml fig_4_18_seq_uc02
autonumber
skinparam style strictuml
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam responseMessageBelowArrow true
skinparam sequenceMessageAlign center
skinparam participantPadding 14
skinparam sequence {
  ArrowColor #000000
  LifeLineBorderColor #333333
  LifeLineBackgroundColor #FFFFFF
  ActorBorderColor #000000
  ActorBackgroundColor #FFFFFF
  BoundaryBorderColor #000000
  BoundaryBackgroundColor #FFFFFF
  ControlBorderColor #000000
  ControlBackgroundColor #FFFFFF
  EntityBorderColor #000000
  EntityBackgroundColor #FFFFFF
  GroupBorderColor #333333
  GroupBackgroundColor #F8FAFC
}

actor "Admin / Manager" as A
boundary "FormMasterBarang" as B1
boundary "FormMasterSatuan" as B2
control "Products / Satuan Route" as C
entity "Satuan" as E1
entity "Barang" as E2
entity "StokBarang" as E3
entity "AuditLog" as E4

A -> B2 : Isi nama satuan, kode, dan rasio konversi (K)
activate B2
B2 -> C : POST /api/master/satuan(kode, nama, konversi)
activate C
C -> C : hasPermission(MANAGE_MASTER) & validasi K > 0
alt Konversi <= 0 atau nama satuan duplikat
  C --> B2 : HTTP 400 Pesan penolakan validasi satuan
  B2 --> A : Tampilkan peringatan kesalahan satuan
else Input satuan valid
  C -> E1 : create(kode, nama, konversi)
  C -> E4 : createAuditLog(CREATE_SATUAN)
  C --> B2 : HTTP 201 { success: true, satuan }
  B2 --> A : Perbarui daftar pilihan satuan
end
deactivate C
deactivate B2

A -> B1 : Isi nama barang, kategori, satuanId, hargaBeli, het, minStok
activate B1
B1 -> C : POST /api/products(payload)
activate C
C -> C : hasPermission(MANAGE_MASTER) & validasi hargaBeli > 0
alt Harga beli <= 0 atau kode barang duplikat
  C --> B1 : HTTP 400 Pesan penolakan validasi barang
  B1 --> A : Tampilkan peringatan kesalahan input
else Input barang valid
  C -> E2 : $transaction: create(kode, nama, kategoriId, satuanId, hargaBeli, het, minStok)
  C -> E3 : upsert(barangId, lokasi="Toko", stokAwal)
  C -> E4 : createAuditLog(CREATE_BARANG)
  C --> B1 : HTTP 201 { success: true, product }
  B1 --> A : Segarkan daftar katalog master barang
end
deactivate C
deactivate B1
@enduml
```

### Gambar 4.19 — Sequence Diagram UC-03 Transaksi Penjualan Kasir POS (`fig_4_19_seq_uc03.png`)
```plantuml
@startuml fig_4_19_seq_uc03
autonumber
skinparam style strictuml
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam responseMessageBelowArrow true
skinparam sequenceMessageAlign center
skinparam participantPadding 14
skinparam sequence {
  ArrowColor #000000
  LifeLineBorderColor #333333
  LifeLineBackgroundColor #FFFFFF
  ActorBorderColor #000000
  ActorBackgroundColor #FFFFFF
  BoundaryBorderColor #000000
  BoundaryBackgroundColor #FFFFFF
  ControlBorderColor #000000
  ControlBackgroundColor #FFFFFF
  EntityBorderColor #000000
  EntityBackgroundColor #FFFFFF
  GroupBorderColor #333333
  GroupBackgroundColor #F8FAFC
}

actor "Kasir" as K
boundary "LayarPOSKasir" as B1
boundary "DialogKonfirmasiBayar" as B2
boundary "StrukFakturView" as B3
control "CheckoutRoute" as Ctrl
entity "Barang" as EBarang
entity "StokBarang" as EStok
entity "NomorDokumen" as ENom
entity "FakturJual" as EFJ
entity "FakturJualDetail" as EFJD

K -> B1 : Pilih barang, satuan jual, dan kuantitas
activate B1
B1 --> K : Hitung subtotal & konversi kuantitas dasar
deactivate B1

K -> B2 : Pilih metode bayar, input tunai, tekan Konfirmasi
activate B2
B2 -> Ctrl : POST /api/pos/checkout(payload)
activate Ctrl
Ctrl -> Ctrl : validateCheckoutTotals() & validateCashPayment()
alt Keranjang kosong / total tidak valid / uang tunai kurang
  Ctrl --> B2 : HTTP 400 { error }
  B2 --> K : Tampilkan pesan penolakan pembayaran
else Validasi pembayaran lolos
  Ctrl -> ENom : generateNomor("FJ", now)
  ENom --> Ctrl : nomor ("FJ/MMYY/XXXXX")
  Ctrl -> EBarang : $transaction: findMany(barang + stokBarang)
  Ctrl -> EStok : validateStoreStockAvailability(items, lokasi="Toko")
  alt Stok lokasi Toko tidak mencukupi (termasuk jika Gudang tersedia)
    Ctrl -> Ctrl : throw Error("Stok etalase Toko tidak cukup") & ROLLBACK
    Ctrl --> B2 : HTTP 400 { error, saran Mutasi Stok }
    B2 --> K : Tampilkan peringatan stok Toko kurang
  else Stok lokasi Toko mencukupi
    Ctrl -> EFJ : create(nomor, customerId, subtotal, total, tipeBayar)
    Ctrl -> EFJD : create(fjId, barangId, satuanId, qty, harga, total, keterangan)
    Ctrl -> EStok : update(lokasi="Toko", decrement: qty * conversionFactor)
    Ctrl -> EBarang : evaluateMinStockAlert(sisaStokToko, minStok)
    Ctrl --> B3 : HTTP 200 { invoiceNo, lowStockAlerts }
    activate B3
    B3 --> K : Tampilkan struk faktur & lencana stok minimum (jika aktif)
    deactivate B3
  end
end
deactivate Ctrl
deactivate B2
@enduml
```

### Gambar 4.20 — Sequence Diagram UC-04 Penerbitan Pesanan Pembelian / PO (`fig_4_20_seq_uc04.png`)
```plantuml
@startuml fig_4_20_seq_uc04
autonumber
skinparam style strictuml
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam responseMessageBelowArrow true
skinparam sequenceMessageAlign center
skinparam participantPadding 14
skinparam sequence {
  ArrowColor #000000
  LifeLineBorderColor #333333
  LifeLineBackgroundColor #FFFFFF
  ActorBorderColor #000000
  ActorBackgroundColor #FFFFFF
  BoundaryBorderColor #000000
  BoundaryBackgroundColor #FFFFFF
  ControlBorderColor #000000
  ControlBackgroundColor #FFFFFF
  EntityBorderColor #000000
  EntityBackgroundColor #FFFFFF
  GroupBorderColor #333333
  GroupBackgroundColor #F8FAFC
}

actor "Admin / Manager" as A
boundary "FormPurchaseOrder" as B
control "PORoute" as C
entity "NomorDokumen" as EN
entity "Barang" as EB
entity "PurchaseOrder" as EPO
entity "PurchaseOrderDetail" as EPOD

A -> B : Pilih supplier, daftar barang, qty, dan harga beli
activate B
B -> C : POST /api/pembelian/po(supplierId, items)
activate C
C -> C : hasPermission(MANAGE_PO) & assertCurrentPeriodOpen()
alt Supplier kosong / item kosong / qty <= 0 / periode Closed
  C --> B : HTTP 400 Data PO tidak valid
  B --> A : Tampilkan pesan galat
else Validasi PO lolos
  C -> EN : generateNomor("PO", now)
  EN --> C : nomor ("PO/MMYY/XXXXX")
  C -> EB : $transaction: findMany(barang aktif)
  C -> EPO : create(nomor, supplierId, total, status="Baru")
  C -> EPOD : createMany(poId, barangId, satuanId, qty, harga)
  C --> B : HTTP 201 { success: true, id }
  B --> A : Tampilkan konfirmasi PO terbit
end
deactivate C
deactivate B
@enduml
```

### Gambar 4.21 — Sequence Diagram UC-05 Penerimaan Barang Pemasok / GRN (`fig_4_21_seq_uc05.png`)
```plantuml
@startuml fig_4_21_seq_uc05
autonumber
skinparam style strictuml
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam responseMessageBelowArrow true
skinparam sequenceMessageAlign center
skinparam participantPadding 14
skinparam sequence {
  ArrowColor #000000
  LifeLineBorderColor #333333
  LifeLineBackgroundColor #FFFFFF
  ActorBorderColor #000000
  ActorBackgroundColor #FFFFFF
  BoundaryBorderColor #000000
  BoundaryBackgroundColor #FFFFFF
  ControlBorderColor #000000
  ControlBackgroundColor #FFFFFF
  EntityBorderColor #000000
  EntityBackgroundColor #FFFFFF
  GroupBorderColor #333333
  GroupBackgroundColor #F8FAFC
}

actor "Petugas Gudang" as G
boundary "FormPenerimaanBarang" as B
control "GRNRoute" as C
entity "NomorDokumen" as EN
entity "PenerimaanBarang" as EGRN
entity "PenerimaanBarangDetail" as EGRND
entity "StokBarang" as ES
entity "PurchaseOrder" as EPO

G -> B : Pilih PO / Supplier, input item dan nomor surat jalan
activate B
B -> C : POST /api/pembelian/grn(poId, items, keterangan)
activate C
C -> C : hasPermission(MANAGE_PENERIMAAN) & validasi item
alt Item kosong / PO tidak ditemukan / qty <= 0
  C --> B : HTTP 400 Pesan galat penerimaan
  B --> G : Tampilkan peringatan
else Validasi GRN lolos
  C -> EN : generateNomor("GRN", now)
  EN --> C : nomor ("GRN/MMYY/XXXXX")
  C -> C : calculateGrnWarehouseIncrement(qty, satuan.konversi)
  C -> EGRN : $transaction: create(nomor, poId, supplierId)
  C -> EGRND : createMany(grnId, barangId, satuanId, qty, harga, total)
  C -> ES : upsert(lokasi="Gudang", increment: qtyDasar)
  C -> EPO : increment qtyDiterima & resolvePurchaseOrderStatus()
  C --> B : HTTP 201 { success: true, id }
  B --> G : Tampilkan GRN tercatat & status PO terbaru
end
deactivate C
deactivate B
@enduml
```

### Gambar 4.22 — Sequence Diagram UC-06 Pencocokan dan Pencatatan Faktur Beli (`fig_4_22_seq_uc06.png`)
```plantuml
@startuml fig_4_22_seq_uc06
autonumber
skinparam style strictuml
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam responseMessageBelowArrow true
skinparam sequenceMessageAlign center
skinparam participantPadding 14
skinparam sequence {
  ArrowColor #000000
  LifeLineBorderColor #333333
  LifeLineBackgroundColor #FFFFFF
  ActorBorderColor #000000
  ActorBackgroundColor #FFFFFF
  BoundaryBorderColor #000000
  BoundaryBackgroundColor #FFFFFF
  ControlBorderColor #000000
  ControlBackgroundColor #FFFFFF
  EntityBorderColor #000000
  EntityBackgroundColor #FFFFFF
  GroupBorderColor #333333
  GroupBackgroundColor #F8FAFC
}

actor "Admin / Manager" as A
boundary "FormFakturBeli" as B
control "FakturBeliRoute" as C
entity "NomorDokumen" as EN
entity "PenerimaanBarang" as EG
entity "FakturBeli" as EF

A -> B : Pilih GRN terverifikasi & nominal tagihan pemasok
activate B
B -> C : POST /api/pembelian/faktur-beli(grnId, subtotal)
activate C
C -> EG : $transaction: findUnique(grnId) & hitung grnTotal
C -> C : validateFakturBeliMatch(grnTotal, inputSubtotal)
alt GRN tidak ditemukan / selisih nominal > Rp 0,05
  C --> B : HTTP 400 Nominal faktur tidak cocok dengan total GRN
  B --> A : Tampilkan peringatan selisih nominal
else Nominal faktur cocok dengan GRN
  C -> EN : generateNomor("FB", now)
  EN --> C : nomor ("FB/MMYY/XXXXX")
  C -> EF : create(nomor, grnId, supplierId, total, statusBayar="Belum")
  C --> B : HTTP 201 { success: true, id }
  B --> A : Tampilkan daftar faktur beli terbaru
end
deactivate C
deactivate B
@enduml
```

### Gambar 4.23 — Sequence Diagram UC-07 Mutasi Stok Antarlokasi (`fig_4_23_seq_uc07.png`)
```plantuml
@startuml fig_4_23_seq_uc07
autonumber
skinparam style strictuml
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam responseMessageBelowArrow true
skinparam sequenceMessageAlign center
skinparam participantPadding 14
skinparam sequence {
  ArrowColor #000000
  LifeLineBorderColor #333333
  LifeLineBackgroundColor #FFFFFF
  ActorBorderColor #000000
  ActorBackgroundColor #FFFFFF
  BoundaryBorderColor #000000
  BoundaryBackgroundColor #FFFFFF
  ControlBorderColor #000000
  ControlBackgroundColor #FFFFFF
  EntityBorderColor #000000
  EntityBackgroundColor #FFFFFF
  GroupBorderColor #333333
  GroupBackgroundColor #F8FAFC
}

actor "Petugas Gudang" as G
boundary "FormMutasiStok" as B
control "MutasiRoute" as C
entity "NomorDokumen" as EN
entity "StokBarang" as ES
entity "MutasiAntarBarang" as EM
entity "AuditLog" as EA

G -> B : Pilih barang, arah (Gudang -> Toko), dan qty
activate B
B -> C : POST /api/gudang/mutasi(barangId, lokasiAsal, lokasiTujuan, qty)
activate C
C -> ES : $transaction: baca StokBarang lokasiAsal
C -> C : validateStockTransfer(asal, tujuan, qty, sourceStock)
alt Lokasi sama / qty <= 0 / stok asal tidak cukup
  C -> C : throw Error & ROLLBACK $transaction
  C --> B : HTTP 400 Stok lokasi asal tidak mencukupi
  B --> G : Tampilkan peringatan gagal transfer
else Validasi transfer lolos
  C -> EN : generateNomor("MAB", now)
  EN --> C : nomor ("MAB/MMYY/XXXXX")
  C -> ES : decrement(lokasiAsal) & upsert/increment(lokasiTujuan)
  C -> EM : create(nomor, brgAsalId, brgTujuanId, qtyKeluar, qtyMasuk, gudang)
  C -> EA : createAuditLog(CREATE_MUTASI)
  C --> B : HTTP 201 { success: true, nomor }
  B --> G : Tampilkan notifikasi sukses & riwayat mutasi terbaru
end
deactivate C
deactivate B
@enduml
```

---

## 6. Class Diagram Terperinci (Subbab 4.5.2 — 18 Kelas + 7 Enum, Garis Siku-Siku)

### Gambar 4.24 — Class Diagram Terperinci (`fig_4_24_class_diagram.png`)
```plantuml
@startuml fig_4_24_class_diagram
skinparam backgroundColor #FFFFFF
skinparam shadowing false
skinparam linetype ortho
skinparam defaultFontName Arial
skinparam defaultFontSize 10
skinparam classAttributeIconSize 0
skinparam nodesep 45
skinparam ranksep 55
skinparam class {
  BackgroundColor #FFFFFF
  BorderColor #000000
  ArrowColor #000000
}
hide circle

together {
  enum AksesLevel <<Enum>> {
    Manager
    Admin
    Kasir
    Gudang
  }

  enum LokasiStok <<Enum>> {
    Toko
    Gudang
  }

  enum JenisHarga <<Enum>> {
    Normal
    Khusus
    Grosir
  }

  enum TipeBayarFJ <<Enum>> {
    Tunai
    Piutang
    BayarDitempat
    Debit
  }

  enum StatusPO <<Enum>> {
    Baru
    TerimaSebagian
    TerimaSemua
    Batal
    Tutup
  }

  enum StatusBayar <<Enum>> {
    Belum
    Sebagian
    Lunas
  }

  enum AuditAction <<Enum>> {
    CREATE
    UPDATE
    DELETE
    LOGIN
    LOGOUT
    OVERRIDE
  }
}

together {
  class User {
    -id : Int
    -loginId : String
    -namaLogin : String
    -passwordHash : String
    -aksesLevel : AksesLevel
    -status : Boolean
    --
    +authenticateUser(loginId, password) : LoginResult
    +hasPermission(permission) : Boolean
    +generateAccessToken() : String
  }

  class RefreshToken {
    -id : Int
    -userId : Int
    -token : String
    -expiresAt : DateTime
    -revokedAt : DateTime
    --
    +generateRefreshToken(userId) : RefreshToken
    +revoke() : void
  }

  class AuditLog {
    -id : Int
    -userId : Int
    -action : AuditAction
    -tableName : String
    -recordId : String
    -createdAt : DateTime
    --
    +createAuditLog(action, tableName, recordId) : AuditLog
  }

  class NomorDokumen {
    -id : Int
    -tipe : VarChar(10)
    -bulan : Char(4)
    -lastNumber : Int
    --
    +generateNomor(tipe, tanggal) : String
    +formatDocumentNumber(tipe, tanggal, seq) : String
  }
}

together {
  class Kategori {
    -id : Int
    -kode : String
    -nama : String
    -status : Boolean
    --
    +create() : Kategori
    +update() : Kategori
  }

  class Satuan {
    -id : Int
    -kode : String
    -nama : String
    -konversi : Decimal(10,4)
    -status : Boolean
    --
    +calculateBaseQuantity(qty) : Decimal
  }

  class Barang {
    -id : Int
    -kode : String
    -nama : String
    -kategoriId : Int
    -satuanId : Int
    -hargaBeli : Decimal(15,2)
    -het : Decimal(15,2)
    -minStok : Decimal(10,2)
    -barcode : String
    --
    +evaluateMinStockAlert(stokToko) : LowStockAlert
  }

  class StokBarang {
    -id : Int
    -barangId : Int
    -lokasi : LokasiStok
    -stok : Decimal(10,2)
    -updatedAt : DateTime
    --
    +validateStoreStockAvailability(required) : Boolean
    +decrement(qtyDasar) : void
    +increment(qtyDasar) : void
  }

  class MutasiAntarBarang {
    -id : Int
    -nomor : String
    -tanggal : DateTime
    -brgAsalId : Int
    -brgTujuanId : Int
    -qtyKeluar : Decimal(10,2)
    -qtyMasuk : Decimal(10,2)
    -gudang : String
    -userId : Int
    --
    +validateStockTransfer() : Boolean
    +executeAtomicTransfer() : MutasiAntarBarang
  }
}

together {
  class Customer {
    -id : Int
    -kode : String
    -nama : String
    -jenisHarga : JenisHarga
    --
    +findOrCreateUmum() : Customer
  }

  class FakturJual {
    -id : Int
    -nomor : String
    -tanggal : DateTime
    -customerId : Int
    -userId : Int
    -subtotal : Decimal(15,2)
    -diskon : Decimal(15,2)
    -total : Decimal(15,2)
    -tipeBayar : TipeBayarFJ
    -statusBayar : StatusBayar
    --
    +validateCheckoutTotals() : Boolean
    +validateCashPayment() : Decimal
    +createAtomicCheckout() : FakturJual
  }

  class FakturJualDetail {
    -id : Int
    -fjId : Int
    -barangId : Int
    -satuanId : Int
    -qty : Decimal(10,2)
    -harga : Decimal(15,2)
    -total : Decimal(15,2)
    -keterangan : String
    --
    +recordSnapshot() : FakturJualDetail
  }
}

together {
  class Supplier {
    -id : Int
    -kode : String
    -nama : String
    -top : Int
    -status : Boolean
    --
    +listActive() : Supplier[]
  }

  class PurchaseOrder {
    -id : Int
    -nomor : String
    -tanggal : DateTime
    -supplierId : Int
    -userId : Int
    -subtotal : Decimal(15,2)
    -total : Decimal(15,2)
    -status : StatusPO
    --
    +createPO() : PurchaseOrder
    +resolvePurchaseOrderStatus() : StatusPO
  }

  class PurchaseOrderDetail {
    -id : Int
    -poId : Int
    -barangId : Int
    -satuanId : Int
    -qty : Decimal(10,2)
    -qtyDiterima : Decimal(10,2)
    -harga : Decimal(15,2)
    --
    +incrementReceived(qty) : void
  }

  class PenerimaanBarang {
    -id : Int
    -nomor : String
    -tanggal : DateTime
    -poId : Int
    -supplierId : Int
    -userId : Int
    --
    +calculateGrnWarehouseIncrement(qty, conv) : Decimal
    +recordGRNAtomic() : PenerimaanBarang
  }

  class PenerimaanBarangDetail {
    -id : Int
    -grnId : Int
    -barangId : Int
    -satuanId : Int
    -qty : Decimal(10,2)
    -harga : Decimal(15,2)
    -total : Decimal(15,2)
    --
    +calculateLineTotal() : Decimal
  }

  class FakturBeli {
    -id : Int
    -nomor : String
    -tanggal : DateTime
    -grnId : Int
    -supplierId : Int
    -userId : Int
    -subtotal : Decimal(15,2)
    -total : Decimal(15,2)
    -statusBayar : StatusBayar
    --
    +validateFakturBeliMatch(grnTotal, invTotal) : Decimal
    +createInvoice() : FakturBeli
  }
}

User "1" -- "0..*" RefreshToken : memiliki
User "1" -- "0..*" AuditLog : mencatat
User "1" -- "0..*" FakturJual : memproses
User "1" -- "0..*" PurchaseOrder : menerbitkan
User "1" -- "0..*" PenerimaanBarang : menerima
User "1" -- "0..*" FakturBeli : membukukan
User "1" -- "0..*" MutasiAntarBarang : memindahkan
Kategori "1" -- "0..*" Barang : mengelompokkan
Satuan "1" -- "0..*" Barang : satuan dasar
Barang "1" *-- "2" StokBarang : lokasi stok
Customer "1" -- "0..*" FakturJual : bertransaksi
FakturJual "1" *-- "1..*" FakturJualDetail : memuat
Barang "1" -- "0..*" FakturJualDetail : dibeli
Barang "1" -- "0..*" MutasiAntarBarang : dipindahkan
Supplier "1" -- "0..*" PurchaseOrder : dipesan ke
PurchaseOrder "1" *-- "1..*" PurchaseOrderDetail : merinci
Barang "1" -- "0..*" PurchaseOrderDetail : dipesan
Supplier "1" -- "0..*" PenerimaanBarang : mengirim
PurchaseOrder "0..1" -- "0..*" PenerimaanBarang : direalisasikan
PenerimaanBarang "1" *-- "1..*" PenerimaanBarangDetail : merinci
Barang "1" -- "0..*" PenerimaanBarangDetail : diterima
Supplier "1" -- "0..*" FakturBeli : menagih
PenerimaanBarang "0..1" -- "0..*" FakturBeli : ditagihkan
@enduml
```
