"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRightLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";

type Lokasi = "Gudang" | "Toko";

interface MutasiRow {
  id: number;
  nomor: string;
  tanggal: string;
  barangId: number;
  barangKode: string;
  barangNama: string;
  satuanNama: string;
  qtyKeluar: number;
  qtyMasuk: number;
  arahTransfer: string;
  keterangan: string;
  petugas: string;
}

interface ProductStockOption {
  id: number;
  kode: string;
  nama: string;
  satuanNama: string;
  minStok: number;
  stokGudang: number;
  stokToko: number;
}

export default function MutasiStokPage() {
  const [rows, setRows] = useState<MutasiRow[]>([]);
  const [products, setProducts] = useState<ProductStockOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [barangId, setBarangId] = useState("");
  const [lokasiAsal, setLokasiAsal] = useState<Lokasi>("Gudang");
  const [qty, setQty] = useState("1");
  const [keterangan, setKeterangan] = useState("");

  const lokasiTujuan: Lokasi = lokasiAsal === "Gudang" ? "Toko" : "Gudang";

  const selectedProduct = useMemo(
    () => products.find((p) => String(p.id) === barangId) || null,
    [products, barangId]
  );

  const availableSourceStock = selectedProduct
    ? lokasiAsal === "Gudang"
      ? selectedProduct.stokGudang
      : selectedProduct.stokToko
    : 0;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/gudang/mutasi");
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal memuat data mutasi stok");
      }
      setRows(json.data || []);
      setProducts(json.products || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memuat data mutasi stok");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async () => {
    const parsedId = Number(barangId);
    const parsedQty = Number(qty);

    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      return toast.error("Pilih barang terlebih dahulu");
    }
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      return toast.error("Kuantitas transfer harus lebih besar dari 0");
    }
    if (parsedQty > availableSourceStock) {
      return toast.error(
        `Stok di ${lokasiAsal} tidak mencukupi (tersedia ${availableSourceStock})`
      );
    }

    setSaving(true);
    try {
      const res = await fetch("/api/gudang/mutasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barangId: parsedId,
          lokasiAsal,
          lokasiTujuan,
          qty: parsedQty,
          keterangan,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal memproses mutasi stok");
      }
      toast.success(`Mutasi ${json.nomor} berhasil diproses (${lokasiAsal} ke ${lokasiTujuan})`);
      setQty("1");
      setKeterangan("");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memproses mutasi stok");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Mutasi Stok Antarlokasi</h1>
          <p className="mt-1 text-slate-600">
            Pemindahan saldo stok secara atomik antara lokasi Gudang dan etalase Toko.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-orange-600" />
              Form Mutasi Stok
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Material / Barang</label>
                <select
                  className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm"
                  value={barangId}
                  onChange={(e) => setBarangId(e.target.value)}
                >
                  <option value="">Pilih Barang</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.kode} - {p.nama} (Gudang: {p.stokGudang} | Toko: {p.stokToko} {p.satuanNama})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Arah Pemindahan</label>
                <select
                  className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm"
                  value={lokasiAsal}
                  onChange={(e) => setLokasiAsal(e.target.value as Lokasi)}
                >
                  <option value="Gudang">Gudang -&gt; Toko (Pengisian Etalase)</option>
                  <option value="Toko">Toko -&gt; Gudang (Pengembalian ke Cadangan)</option>
                </select>
              </div>
            </div>

            {selectedProduct && (
              <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm md:grid-cols-3">
                <div>
                  <span className="text-slate-500">Stok Gudang:</span>{" "}
                  <strong className="text-slate-900">
                    {selectedProduct.stokGudang} {selectedProduct.satuanNama}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Stok Toko:</span>{" "}
                  <strong className="text-slate-900">
                    {selectedProduct.stokToko} {selectedProduct.satuanNama}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Batas Min. Stok:</span>{" "}
                  <strong className="text-slate-900">
                    {selectedProduct.minStok} {selectedProduct.satuanNama}
                  </strong>
                </div>
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-[1fr_2fr]">
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">
                  Kuantitas ({selectedProduct?.satuanNama || "Satuan Dasar"})
                </label>
                <Input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700">Keterangan</label>
                <Input
                  placeholder="Contoh: Isi ulang stok etalase harian"
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                />
              </div>
            </div>

            <Button
              className="bg-orange-600 hover:bg-orange-700"
              onClick={handleSubmit}
              disabled={saving || !barangId}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                `Transfer ${lokasiAsal} ke ${lokasiTujuan}`
              )}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Riwayat Mutasi Stok Antarlokasi</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Loader2 className="h-6 w-6 animate-spin text-orange-600" />
            ) : rows.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada riwayat mutasi stok.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left">Nomor</th>
                      <th className="px-3 py-2 text-left">Tanggal</th>
                      <th className="px-3 py-2 text-left">Barang</th>
                      <th className="px-3 py-2 text-left">Arah</th>
                      <th className="px-3 py-2 text-right">Kuantitas</th>
                      <th className="px-3 py-2 text-left">Petugas</th>
                      <th className="px-3 py-2 text-left">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 font-mono text-xs">{r.nomor}</td>
                        <td className="px-3 py-2">{formatDate(r.tanggal)}</td>
                        <td className="px-3 py-2">{r.barangNama}</td>
                        <td className="px-3 py-2">{r.arahTransfer}</td>
                        <td className="px-3 py-2 text-right">
                          {r.qtyMasuk} {r.satuanNama}
                        </td>
                        <td className="px-3 py-2">{r.petugas}</td>
                        <td className="px-3 py-2">{r.keterangan}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
