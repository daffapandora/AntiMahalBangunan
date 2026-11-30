"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Row { id: number; nomor: string; tanggal: string; dariKas: string; keKas: string; nominal: number; biayaTransfer: number; }
interface Opt { id: number; nama: string; }

export default function MutasiDanaPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [kasbank, setKasbank] = useState<Opt[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [dariKasId, setDariKasId] = useState("");
  const [keKasId, setKeKasId] = useState("");
  const [nominal, setNominal] = useState("0");
  const [biayaTransfer, setBiayaTransfer] = useState("0");
  const [keterangan, setKeterangan] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, kasRes] = await Promise.all([fetch("/api/keuangan/mutasi-dana"), fetch("/api/pos/settings")]);
      const json = await res.json();
      const kasJson = await kasRes.json();
      if (json.success) setRows(json.data || []);
      if (kasJson.success) setKasbank(kasJson.data?.kasBank || []);
    } catch {
      toast.error("Gagal memuat mutasi dana");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const submit = async () => {
    const did = Number(dariKasId);
    const kid = Number(keKasId);
    const n = Number(nominal);
    const b = Number(biayaTransfer);

    if (!Number.isInteger(did) || did <= 0) return toast.error("Pilih kas asal");
    if (!Number.isInteger(kid) || kid <= 0) return toast.error("Pilih kas tujuan");
    if (did === kid) return toast.error("Kas asal dan tujuan harus berbeda");
    if (!Number.isFinite(n) || n <= 0) return toast.error("Nominal tidak valid");
    if (!Number.isFinite(b) || b < 0) return toast.error("Biaya transfer tidak valid");

    setSaving(true);
    try {
      const res = await fetch("/api/keuangan/mutasi-dana", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dariKasId: did, keKasId: kid, nominal: n, biayaTransfer: b, keterangan }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Gagal membuat mutasi dana");
      toast.success("Mutasi dana berhasil disimpan");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membuat mutasi dana");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Mutasi Dana</h1>
          <p className="mt-1 text-slate-600">Transfer antar rekening kas/bank internal.</p>
        </div>

        <Card>
          <CardHeader><CardTitle>Buat Mutasi Dana</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <select className="h-10 w-full rounded-md border border-slate-200 px-3" value={dariKasId} onChange={(e) => setDariKasId(e.target.value)}>
              <option value="">Kas Asal</option>
              {kasbank.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
            </select>
            <select className="h-10 w-full rounded-md border border-slate-200 px-3" value={keKasId} onChange={(e) => setKeKasId(e.target.value)}>
              <option value="">Kas Tujuan</option>
              {kasbank.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
            </select>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Nominal Transfer</label>
              <Input type="number" min="1" value={nominal} onChange={(e) => setNominal(e.target.value)} placeholder="Contoh: 1000000" />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Biaya Transfer / Admin</label>
              <Input type="number" min="0" value={biayaTransfer} onChange={(e) => setBiayaTransfer(e.target.value)} placeholder="Contoh: 6500" />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Keterangan (Opsional)</label>
              <Input value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Keterangan mutasi" />
            </div>
            <Button className="bg-orange-600 hover:bg-orange-700" onClick={submit} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Simpan Mutasi"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Riwayat Mutasi Dana</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Loader2 className="h-6 w-6 animate-spin text-orange-600" /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left">Nomor</th>
                      <th className="px-3 py-2 text-left">Tanggal</th>
                      <th className="px-3 py-2 text-left">Dari</th>
                      <th className="px-3 py-2 text-left">Ke</th>
                      <th className="px-3 py-2 text-right">Nominal</th>
                      <th className="px-3 py-2 text-right">Biaya</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 font-mono text-xs">{r.nomor}</td>
                        <td className="px-3 py-2">{formatDate(r.tanggal)}</td>
                        <td className="px-3 py-2">{r.dariKas}</td>
                        <td className="px-3 py-2">{r.keKas}</td>
                        <td className="px-3 py-2 text-right">{formatCurrency(r.nominal)}</td>
                        <td className="px-3 py-2 text-right">{formatCurrency(r.biayaTransfer)}</td>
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
