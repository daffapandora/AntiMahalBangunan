"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Row { id: number; nomor: string; tanggal: string; supplier: string; kasBank: string; total: number; }
interface Opt { id: number; nama: string; }
interface OpenFaktur { id: number; nomor: string; tanggal: string; total: number; paid: number; sisa: number; }
interface DetailRow { key: number; fakturBeliId: string; nominal: string; }

const blankDetail = (): DetailRow => ({ key: Date.now() + Math.floor(Math.random() * 1000), fakturBeliId: "", nominal: "0" });

export default function PelunasanHutangPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [suppliers, setSuppliers] = useState<Opt[]>([]);
  const [kasbank, setKasbank] = useState<Opt[]>([]);
  const [openFakturs, setOpenFakturs] = useState<OpenFaktur[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingOpenFaktur, setLoadingOpenFaktur] = useState(false);

  const [supplierId, setSupplierId] = useState("");
  const [kasBankId, setKasBankId] = useState("");
  const [details, setDetails] = useState<DetailRow[]>([blankDetail()]);
  const [keterangan, setKeterangan] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, supRes, kasRes] = await Promise.all([
        fetch("/api/keuangan/pelunasan-hutang"),
        fetch("/api/master/supplier?active=active"),
        fetch("/api/pos/settings"),
      ]);
      const json = await res.json();
      const supJson = await supRes.json();
      const kasJson = await kasRes.json();
      if (json.success) setRows(json.data || []);
      if (supJson.success) setSuppliers(supJson.data || []);
      if (kasJson.success) setKasbank(kasJson.data?.kasBank || []);
    } catch {
      toast.error("Gagal memuat pelunasan hutang");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const sid = Number(supplierId);
    if (!Number.isInteger(sid) || sid <= 0) {
      setOpenFakturs([]);
      setDetails([blankDetail()]);
      return;
    }

    const fetchOpenFakturs = async () => {
      setLoadingOpenFaktur(true);
      try {
        const res = await fetch(`/api/keuangan/pelunasan-hutang?mode=open-faktur&supplierId=${sid}`);
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error || "Gagal memuat faktur hutang");
        setOpenFakturs(json.data || []);
        setDetails((json.data || []).length > 0 ? [{ ...blankDetail(), fakturBeliId: String(json.data[0].id), nominal: String(json.data[0].sisa) }] : [blankDetail()]);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Gagal memuat faktur hutang");
      } finally {
        setLoadingOpenFaktur(false);
      }
    };

    fetchOpenFakturs();
  }, [supplierId]);

  const submit = async () => {
    const sid = Number(supplierId);
    const kid = Number(kasBankId);
    if (!Number.isInteger(sid) || sid <= 0) return toast.error("Pilih supplier");
    if (!Number.isInteger(kid) || kid <= 0) return toast.error("Pilih kas/bank");

    const payloadDetails = details
      .map((d) => ({ fakturBeliId: Number(d.fakturBeliId), nominal: Number(d.nominal) }))
      .filter((d) => Number.isInteger(d.fakturBeliId) && d.fakturBeliId > 0 && Number.isFinite(d.nominal) && d.nominal > 0);

    if (payloadDetails.length === 0) return toast.error("Minimal satu detail pelunasan wajib diisi");

    setSaving(true);
    try {
      const res = await fetch("/api/keuangan/pelunasan-hutang", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ supplierId: sid, kasBankId: kid, details: payloadDetails, keterangan }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Gagal membuat pelunasan hutang");
      toast.success("Pelunasan hutang berhasil disimpan");
      setDetails([blankDetail()]);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membuat pelunasan hutang");
    } finally {
      setSaving(false);
    }
  };

  const updateDetail = (key: number, patch: Partial<DetailRow>) => {
    setDetails((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const onFakturChange = (key: number, fakturBeliId: string) => {
    const selected = openFakturs.find((f) => String(f.id) === fakturBeliId);
    updateDetail(key, { fakturBeliId, nominal: selected ? String(selected.sisa) : "0" });
  };

  const totalDraft = details.reduce((sum, row) => {
    const n = Number(row.nominal);
    if (!Number.isFinite(n)) return sum;
    return sum + n;
  }, 0);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Pelunasan Hutang</h1>
          <p className="mt-1 text-slate-600">Transaksi pelunasan hutang supplier.</p>
        </div>

        <Card>
          <CardHeader><CardTitle>Buat Pelunasan Hutang</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <select className="h-10 w-full rounded-md border border-slate-200 px-3" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">Pilih Supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
            </select>
            <select className="h-10 w-full rounded-md border border-slate-200 px-3" value={kasBankId} onChange={(e) => setKasBankId(e.target.value)}>
              <option value="">Pilih Kas/Bank</option>
              {kasbank.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
            </select>
            <div className="space-y-2 rounded-md border border-slate-200 p-3">
              {loadingOpenFaktur ? (
                <div className="py-2 text-sm text-slate-500">Memuat faktur hutang...</div>
              ) : openFakturs.length === 0 ? (
                <div className="py-2 text-sm text-slate-500">Belum ada faktur hutang outstanding untuk supplier ini.</div>
              ) : (
                details.map((detail, idx) => {
                  const selected = openFakturs.find((f) => String(f.id) === detail.fakturBeliId);
                  return (
                    <div key={detail.key} className="grid gap-2 md:grid-cols-[1.5fr_1fr_auto]">
                      <select className="h-10 rounded-md border border-slate-200 px-3" value={detail.fakturBeliId} onChange={(e) => onFakturChange(detail.key, e.target.value)}>
                        <option value="">Pilih Faktur Beli</option>
                        {openFakturs.map((f) => (
                          <option key={f.id} value={f.id}>{f.nomor} | Sisa {formatCurrency(f.sisa)}</option>
                        ))}
                      </select>
                      <Input type="number" min="0.01" step="0.01" value={detail.nominal} onChange={(e) => updateDetail(detail.key, { nominal: e.target.value })} placeholder="Nominal" />
                      <Button type="button" variant="outline" onClick={() => setDetails((prev) => prev.filter((row) => row.key !== detail.key))} disabled={details.length === 1 && idx === 0}>Hapus</Button>
                      {selected ? <div className="md:col-span-3 text-xs text-slate-500">Sisa faktur terpilih: {formatCurrency(selected.sisa)}</div> : null}
                    </div>
                  );
                })
              )}
              <div className="flex items-center justify-between">
                <Button type="button" variant="outline" onClick={() => setDetails((prev) => [...prev, blankDetail()])} disabled={openFakturs.length === 0}>Tambah Baris</Button>
                <div className="text-sm font-semibold text-slate-700">Total Draft: {formatCurrency(totalDraft)}</div>
              </div>
            </div>
            <Input value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Keterangan" />
            <Button className="bg-orange-600 hover:bg-orange-700" onClick={submit} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Simpan Pelunasan"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Riwayat Pelunasan Hutang</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Loader2 className="h-6 w-6 animate-spin text-orange-600" /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left">Nomor</th>
                      <th className="px-3 py-2 text-left">Tanggal</th>
                      <th className="px-3 py-2 text-left">Supplier</th>
                      <th className="px-3 py-2 text-left">Kas/Bank</th>
                      <th className="px-3 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 font-mono text-xs">{r.nomor}</td>
                        <td className="px-3 py-2">{formatDate(r.tanggal)}</td>
                        <td className="px-3 py-2">{r.supplier}</td>
                        <td className="px-3 py-2">{r.kasBank}</td>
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
