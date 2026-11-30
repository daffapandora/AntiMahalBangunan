"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Opt { id: number; nomor?: string; nama?: string; }
interface Row { id: number; nomor: string; tanggal: string; supplier: string; grnNomor: string; total: number; statusBayar: string; }

export default function FakturBeliPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [grns, setGrns] = useState<Opt[]>([]);
  const [suppliers, setSuppliers] = useState<Opt[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [grnId, setGrnId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [subtotal, setSubtotal] = useState("0");
  const [keterangan, setKeterangan] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [fbRes, grnRes, supRes] = await Promise.all([
        fetch("/api/pembelian/faktur-beli"),
        fetch("/api/pembelian/grn"),
        fetch("/api/master/supplier?active=active"),
      ]);
      const fbJson = await fbRes.json();
      const grnJson = await grnRes.json();
      const supJson = await supRes.json();
      if (fbJson.success) setRows(fbJson.data || []);
      if (grnJson.success) setGrns(grnJson.data || []);
      if (supJson.success) setSuppliers(supJson.data || []);
    } catch {
      toast.error("Gagal memuat faktur beli");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const createFaktur = async () => {
    const sid = Number(supplierId);
    const sub = Number(subtotal);
    if (!grnId && (!Number.isInteger(sid) || sid <= 0)) return toast.error("Pilih supplier atau GRN");
    if (!Number.isFinite(sub) || sub < 0) return toast.error("Subtotal tidak valid");

    setSaving(true);
    try {
      const res = await fetch("/api/pembelian/faktur-beli", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grnId: grnId ? Number(grnId) : null, supplierId: sid || null, subtotal: sub, keterangan }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Gagal membuat faktur beli");
      toast.success("Faktur beli berhasil dibuat");
      setSubtotal("0");
      setKeterangan("");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membuat faktur beli");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Faktur Beli</h1>
          <p className="mt-1 text-slate-600">Buat faktur beli dari GRN atau manual supplier.</p>
        </div>

        <Card>
          <CardHeader><CardTitle>Buat Faktur Beli</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <select className="h-10 w-full rounded-md border border-slate-200 px-3" value={grnId} onChange={(e) => setGrnId(e.target.value)}>
              <option value="">Tanpa GRN</option>
              {grns.map((g) => <option key={g.id} value={g.id}>{g.nomor}</option>)}
            </select>
            <select className="h-10 w-full rounded-md border border-slate-200 px-3" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">Pilih Supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
            </select>
            <Input type="number" min="0" value={subtotal} onChange={(e) => setSubtotal(e.target.value)} placeholder="Subtotal" />
            <Input value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Keterangan" />
            <Button className="bg-orange-600 hover:bg-orange-700" onClick={createFaktur} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Simpan Faktur"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Daftar Faktur Beli</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Loader2 className="h-6 w-6 animate-spin text-orange-600" /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left">Nomor</th>
                      <th className="px-3 py-2 text-left">Tanggal</th>
                      <th className="px-3 py-2 text-left">Supplier</th>
                      <th className="px-3 py-2 text-left">GRN</th>
                      <th className="px-3 py-2 text-left">Status</th>
                      <th className="px-3 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 font-mono text-xs">{r.nomor}</td>
                        <td className="px-3 py-2">{formatDate(r.tanggal)}</td>
                        <td className="px-3 py-2">{r.supplier}</td>
                        <td className="px-3 py-2">{r.grnNomor}</td>
                        <td className="px-3 py-2">{r.statusBayar}</td>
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
