-- Migration: Add SuratJalan and SuratJalanItem models
-- Run: npx prisma migrate dev --name add_surat_jalan

CREATE TYPE "StatusSuratJalan" AS ENUM ('Disiapkan', 'Dikirim', 'Sampai', 'Selesai', 'Batal');

CREATE TABLE "surat_jalan" (
  "id"             SERIAL PRIMARY KEY,
  "nomor"          VARCHAR(50) NOT NULL UNIQUE,
  "tanggal"        DATE NOT NULL,
  "faktur_jual_id" INTEGER NOT NULL REFERENCES "faktur_jual"("id"),
  "alamat_tujuan"  TEXT,
  "nama_supir"     VARCHAR(100),
  "kendaraan"      VARCHAR(100),
  "status"         "StatusSuratJalan" NOT NULL DEFAULT 'Disiapkan',
  "keterangan"     TEXT,
  "tgl_sampai"     TIMESTAMP,
  "tgl_selesai"    TIMESTAMP,
  "user_id"        INTEGER NOT NULL REFERENCES "users"("id"),
  "created_at"     TIMESTAMP NOT NULL DEFAULT NOW(),
  "updated_at"     TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE "surat_jalan_item" (
  "id"           SERIAL PRIMARY KEY,
  "sj_id"        INTEGER NOT NULL REFERENCES "surat_jalan"("id") ON DELETE CASCADE,
  "barang_id"    INTEGER NOT NULL REFERENCES "barang"("id"),
  "satuan_id"    INTEGER NOT NULL REFERENCES "satuan"("id"),
  "qty"          DECIMAL(10,2) NOT NULL,
  "keterangan"   TEXT
);

CREATE INDEX "idx_surat_jalan_faktur" ON "surat_jalan"("faktur_jual_id");
CREATE INDEX "idx_surat_jalan_status" ON "surat_jalan"("status");
CREATE INDEX "idx_surat_jalan_tanggal" ON "surat_jalan"("tanggal");
