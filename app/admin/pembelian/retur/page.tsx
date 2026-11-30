"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatDate } from "@/lib/utils";

interface ReturRow { id: number; nomor: string; tanggal: string; fakturBeli: string; supplier: string; total: number; }
interface FakturOpt { id: number; nomor: string; }
interface ProductOption { id: number; name: string; buyPrice: number; }
interface ItemRow { key: number; barangId: string; qty: string; harga: string; }
interface FakturDetailItem { barangId: number; qty: number; harga: number; }
interface FakturDetail { items: FakturDetailItem[]; }

const blankItem = (): ItemRow => ({ key: Date.now() + Math.floor(Math.random() * 1000), barangId: "", qty: "1", harga: "0" });

export default function ReturPembelianPage() {
  const [rows, setRows] = useState<ReturRow[]>([]);
  const [fakturs, setFakturs] = useState<FakturOpt[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [fakturBeliId, setFakturBeliId] = useState("");
  const [items, setItems] = useState<ItemRow[]>([blankItem()]);
  const [keterangan, setKeterangan] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [retRes, fbRes, prodRes] = await Promise.all([fetch("/api/pembelian/retur"), fetch("/api/pembelian/faktur-beli"), fetch("/api/products")]);
      const retJson = await retRes.json();
      const fbJson = await fbRes.json();
      const prodJson = await prodRes.json();
      if (retJson.success) setRows(retJson.data || []);
      if (fbJson.success) setFakturs((fbJson.data || []).map((d: { id: number; nomor: string }) => ({ id: d.id, nomor: d.nomor })));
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
      toast.error("Gagal memuat retur pembelian");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const fakturId = Number(fakturBeliId);
    if (!Number.isInteger(fakturId) || fakturId <= 0) return;

    const applyFaktur = async () => {
      try {
        const res = await fetch(`/api/pembelian/faktur-beli?id=${fakturId}`);
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error || "Gagal memuat detail faktur beli");
        const detail = json.data as FakturDetail;
        const nextItems = (detail.items || []).map((i) => ({
          key: Date.now() + Math.floor(Math.random() * 1000) + i.barangId,
          barangId: String(i.barangId),
          qty: String(i.qty),
          harga: String(i.harga),
        }));
        if (nextItems.length > 0) setItems(nextItems);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Gagal preload item dari faktur");
      }
    };

    applyFaktur();
  }, [fakturBeliId]);

  const createRetur = async () => {
    const fid = Number(fakturBeliId);
    if (!Number.isInteger(fid) || fid <= 0) return toast.error("Pilih faktur beli");

    const payloadItems = items
      .map((item) => ({
        barangId: Number(item.barangId),
        qty: Number(item.qty),
        harga: Number(item.harga),
      }))
      .filter((item) => Number.isInteger(item.barangId) && item.barangId > 0 && Number.isFinite(item.qty) && item.qty > 0);

    if (payloadItems.length === 0) return toast.error("Minimal satu item retur wajib diisi");

    setSaving(true);
    try {
      const res = await fetch("/api/pembelian/retur", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fakturBeliId: fid, items: payloadItems, keterangan }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Gagal membuat retur pembelian");
      toast.success("Retur pembelian berhasil dibuat");
      setItems([blankItem()]);
      setKeterangan("");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membuat retur pembelian");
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
          <h1 className="text-3xl font-bold text-slate-900">Retur Pembelian</h1>
          <p className="mt-1 text-slate-600">Retur barang ke supplier berdasarkan faktur beli.</p>
        </div>

        <Card>
          <CardHeader><CardTitle>Buat Retur Pembelian</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <select className="h-10 w-full rounded-md border border-slate-200 px-3" value={fakturBeliId} onChange={(e) => setFakturBeliId(e.target.value)}>
              <option value="">Pilih Faktur Beli</option>
              {fakturs.map((f) => <option key={f.id} value={f.id}>{f.nomor}</option>)}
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
            <Input value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Keterangan" />
            <Button className="bg-orange-600 hover:bg-orange-700" onClick={createRetur} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Simpan Retur"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Daftar Retur Pembelian</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Loader2 className="h-6 w-6 animate-spin text-orange-600" /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left">Nomor</th>
                      <th className="px-3 py-2 text-left">Tanggal</th>
                      <th className="px-3 py-2 text-left">Faktur</th>
                      <th className="px-3 py-2 text-left">Supplier</th>
                      <th className="px-3 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 font-mono text-xs">{r.nomor}</td>
                        <td className="px-3 py-2">{formatDate(r.tanggal)}</td>
                        <td className="px-3 py-2">{r.fakturBeli}</td>
                        <td className="px-3 py-2">{r.supplier}</td>
                        <td className="px-3 py-2 text-right">{formatCurrency(r.total)}</td>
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
