"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Supplier { id: number; nama: string; }
interface PO { id: number; nomor: string; tanggal: string; supplier: string; status: string; total: number; }
interface ProductOption { id: number; name: string; buyPrice: number; }
interface ItemRow { key: number; barangId: string; qty: string; harga: string; }

const blankItem = (): ItemRow => ({ key: Date.now() + Math.floor(Math.random() * 1000), barangId: "", qty: "1", harga: "0" });

export default function PurchaseOrderPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [rows, setRows] = useState<PO[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [supplierId, setSupplierId] = useState("");
  const [items, setItems] = useState<ItemRow[]>([blankItem()]);
  const [keterangan, setKeterangan] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [poRes, supRes, prodRes] = await Promise.all([
        fetch("/api/pembelian/po"),
        fetch("/api/master/supplier?active=active"),
        fetch("/api/products"),
      ]);
      const poJson = await poRes.json();
      const supJson = await supRes.json();
      const prodJson = await prodRes.json();
      if (poJson.success) setRows(poJson.data || []);
      if (supJson.success) setSuppliers(supJson.data || []);
      if (prodJson.success) {
        setProducts(
          (prodJson.products || []).map((p: { id: string; name: string; units: Array<{ buyPrice: number }> }) => ({
            id: Number(p.id),
            name: p.name,
            buyPrice: Number(p.units?.[0]?.buyPrice ?? 0),
          }))
        );
      }
    } catch {
      toast.error("Gagal memuat data PO");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const createPO = async () => {
    const sid = Number(supplierId);
    if (!Number.isInteger(sid) || sid <= 0) return toast.error("Pilih supplier");

    const payloadItems = items
      .map((item) => ({
        barangId: Number(item.barangId),
        qty: Number(item.qty),
        harga: Number(item.harga),
      }))
      .filter((item) => Number.isInteger(item.barangId) && item.barangId > 0 && Number.isFinite(item.qty) && item.qty > 0);

    if (payloadItems.length === 0) return toast.error("Minimal satu item PO wajib diisi");

    setSaving(true);
    try {
      const res = await fetch("/api/pembelian/po", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ supplierId: sid, items: payloadItems, keterangan }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Gagal membuat PO");
      toast.success("PO berhasil dibuat");
      setItems([blankItem()]);
      setKeterangan("");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membuat PO");
    } finally {
      setSaving(false);
    }
  };

  const onProductChange = (key: number, barangId: string) => {
    setItems((prev) =>
      prev.map((row) => {
        if (row.key !== key) return row;
        const product = products.find((p) => String(p.id) === barangId);
        return { ...row, barangId, harga: product ? String(product.buyPrice) : row.harga };
      })
    );
  };

  const updateItem = (key: number, patch: Partial<ItemRow>) => {
    setItems((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const totalDraft = items.reduce((sum, item) => {
    const qty = Number(item.qty);
    const harga = Number(item.harga);
    if (!Number.isFinite(qty) || !Number.isFinite(harga)) return sum;
    return sum + qty * harga;
  }, 0);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Purchase Order</h1>
          <p className="mt-1 text-slate-600">Buat PO dan monitor status Baru, Terima Sebagian, Terima Semua.</p>
        </div>

        <Card>
          <CardHeader><CardTitle>Buat PO Baru</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <select className="h-10 w-full rounded-md border border-slate-200 px-3" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">Pilih Supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
            </select>
            <div className="space-y-2 rounded-md border border-slate-200 p-3">
              {items.map((item, idx) => (
                <div key={item.key} className="grid gap-2 md:grid-cols-[1.5fr_1fr_1fr_auto]">
                  <select className="h-10 rounded-md border border-slate-200 px-3" value={item.barangId} onChange={(e) => onProductChange(item.key, e.target.value)}>
                    <option value="">Pilih Barang</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <Input type="number" min="0.01" step="0.01" placeholder="Qty" value={item.qty} onChange={(e) => updateItem(item.key, { qty: e.target.value })} />
                  <Input type="number" min="0" step="0.01" placeholder="Harga" value={item.harga} onChange={(e) => updateItem(item.key, { harga: e.target.value })} />
                  <Button type="button" variant="outline" onClick={() => setItems((prev) => prev.filter((row) => row.key !== item.key))} disabled={items.length === 1 && idx === 0}>
                    Hapus
                  </Button>
                </div>
              ))}
              <div className="flex items-center justify-between">
                <Button type="button" variant="outline" onClick={() => setItems((prev) => [...prev, blankItem()])}>Tambah Baris</Button>
                <div className="text-sm font-semibold text-slate-700">Total Draft: {formatCurrency(totalDraft)}</div>
              </div>
            </div>
            <Input placeholder="Keterangan" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} />
            <Button className="bg-orange-600 hover:bg-orange-700" onClick={createPO} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Simpan PO"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Daftar PO</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Loader2 className="h-6 w-6 animate-spin text-orange-600" /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left">Nomor</th>
                      <th className="px-3 py-2 text-left">Tanggal</th>
                      <th className="px-3 py-2 text-left">Supplier</th>
                      <th className="px-3 py-2 text-left">Status</th>
                      <th className="px-3 py-2 text-right">Total</th>
                      <th className="px-3 py-2 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 font-mono text-xs font-bold text-slate-800">{r.nomor}</td>
                        <td className="px-3 py-2">{formatDate(r.tanggal)}</td>
                        <td className="px-3 py-2">{r.supplier}</td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-xs font-semibold">
                            {r.status}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-medium">{formatCurrency(r.total)}</td>
                        <td className="px-3 py-2 text-center">
                          <Link
                            href={`/admin/pembelian/grn?poId=${r.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-semibold border border-emerald-300 transition-all"
                            title="Proses Penerimaan Barang dari PO ini"
                          >
                            Terima GRN ➔
                          </Link>
                        </td>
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
