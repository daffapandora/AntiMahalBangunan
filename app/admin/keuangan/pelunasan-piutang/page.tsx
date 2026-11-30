"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Row { id: number; nomor: string; tanggal: string; customer: string; kasBank: string; tipeBayar: string; total: number; }
interface Opt { id: number; nama: string; }
interface OpenFaktur { id: number; nomor: string; tanggal: string; total: number; paid: number; sisa: number; }
interface DetailRow { key: number; fakturJualId: string; nominal: string; }

const blankDetail = (): DetailRow => ({ key: Date.now() + Math.floor(Math.random() * 1000), fakturJualId: "", nominal: "0" });

export default function PelunasanPiutangPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [customers, setCustomers] = useState<Opt[]>([]);
  const [kasbank, setKasbank] = useState<Opt[]>([]);
  const [openFakturs, setOpenFakturs] = useState<OpenFaktur[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingOpenFaktur, setLoadingOpenFaktur] = useState(false);

  const [customerId, setCustomerId] = useState("");
  const [kasBankId, setKasBankId] = useState("");
  const [tipeBayar, setTipeBayar] = useState("Tunai");
  const [details, setDetails] = useState<DetailRow[]>([blankDetail()]);
  const [keterangan, setKeterangan] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, custRes, kasRes] = await Promise.all([
        fetch("/api/keuangan/pelunasan-piutang"),
        fetch("/api/master/customer?active=active"),
        fetch("/api/pos/settings"),
      ]);
      const json = await res.json();
      const custJson = await custRes.json();
      const kasJson = await kasRes.json();
      if (json.success) setRows(json.data || []);
      if (custJson.success) setCustomers(custJson.data || []);
      if (kasJson.success) setKasbank(kasJson.data?.kasBank || []);
    } catch {
      toast.error("Gagal memuat pelunasan piutang");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const cid = Number(customerId);
    if (!Number.isInteger(cid) || cid <= 0) {
      setOpenFakturs([]);
      setDetails([blankDetail()]);
      return;
    }

    const fetchOpenFakturs = async () => {
      setLoadingOpenFaktur(true);
      try {
        const res = await fetch(`/api/keuangan/pelunasan-piutang?mode=open-faktur&customerId=${cid}`);
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error || "Gagal memuat faktur piutang");
        setOpenFakturs(json.data || []);
        setDetails((json.data || []).length > 0 ? [{ ...blankDetail(), fakturJualId: String(json.data[0].id), nominal: String(json.data[0].sisa) }] : [blankDetail()]);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Gagal memuat faktur piutang");
      } finally {
        setLoadingOpenFaktur(false);
      }
    };

    fetchOpenFakturs();
  }, [customerId]);

  const submit = async () => {
    const cid = Number(customerId);
    const kid = Number(kasBankId);
    if (!Number.isInteger(cid) || cid <= 0) return toast.error("Pilih customer");
    if (!Number.isInteger(kid) || kid <= 0) return toast.error("Pilih kas/bank");

    const payloadDetails = details
      .map((d) => ({ fakturJualId: Number(d.fakturJualId), nominal: Number(d.nominal) }))
      .filter((d) => Number.isInteger(d.fakturJualId) && d.fakturJualId > 0 && Number.isFinite(d.nominal) && d.nominal > 0);

    if (payloadDetails.length === 0) return toast.error("Minimal satu detail pelunasan wajib diisi");

    setSaving(true);
    try {
      const res = await fetch("/api/keuangan/pelunasan-piutang", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId: cid, kasBankId: kid, tipeBayar, details: payloadDetails, keterangan }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Gagal membuat pelunasan piutang");
      toast.success("Pelunasan piutang berhasil disimpan");
      setDetails([blankDetail()]);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membuat pelunasan piutang");
    } finally {
      setSaving(false);
    }
  };

  const updateDetail = (key: number, patch: Partial<DetailRow>) => {
    setDetails((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const onFakturChange = (key: number, fakturJualId: string) => {
    const selected = openFakturs.find((f) => String(f.id) === fakturJualId);
    updateDetail(key, { fakturJualId, nominal: selected ? String(selected.sisa) : "0" });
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
          <h1 className="text-3xl font-bold text-slate-900">Pelunasan Piutang</h1>
          <p className="mt-1 text-slate-600">Transaksi pelunasan piutang customer.</p>
        </div>

        <Card>
          <CardHeader><CardTitle>Buat Pelunasan Piutang</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <select className="h-10 w-full rounded-md border border-slate-200 px-3" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Pilih Customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.nama}</option>)}
            </select>
            <select className="h-10 w-full rounded-md border border-slate-200 px-3" value={kasBankId} onChange={(e) => setKasBankId(e.target.value)}>
              <option value="">Pilih Kas/Bank</option>
              {kasbank.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
            </select>
            <select className="h-10 w-full rounded-md border border-slate-200 px-3" value={tipeBayar} onChange={(e) => setTipeBayar(e.target.value)}>
              <option value="Tunai">Tunai</option>
              <option value="Transfer">Transfer</option>
              <option value="Cek">Cek</option>
              <option value="Giro">Giro</option>
            </select>
            <div className="space-y-2 rounded-md border border-slate-200 p-3">
              {loadingOpenFaktur ? (
                <div className="py-2 text-sm text-slate-500">Memuat faktur piutang...</div>
              ) : openFakturs.length === 0 ? (
                <div className="py-2 text-sm text-slate-500">Belum ada faktur piutang outstanding untuk customer ini.</div>
              ) : (
                details.map((detail, idx) => {
                  const selected = openFakturs.find((f) => String(f.id) === detail.fakturJualId);
                  return (
                    <div key={detail.key} className="grid gap-2 md:grid-cols-[1.5fr_1fr_auto]">
                      <select className="h-10 rounded-md border border-slate-200 px-3" value={detail.fakturJualId} onChange={(e) => onFakturChange(detail.key, e.target.value)}>
                        <option value="">Pilih Faktur Jual</option>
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
          <CardHeader><CardTitle>Riwayat Pelunasan Piutang</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Loader2 className="h-6 w-6 animate-spin text-orange-600" /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left">Nomor</th>
                      <th className="px-3 py-2 text-left">Tanggal</th>
                      <th className="px-3 py-2 text-left">Customer</th>
                      <th className="px-3 py-2 text-left">Kas/Bank</th>
                      <th className="px-3 py-2 text-left">Tipe Bayar</th>
                      <th className="px-3 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 font-mono text-xs">{r.nomor}</td>
                        <td className="px-3 py-2">{formatDate(r.tanggal)}</td>
                        <td className="px-3 py-2">{r.customer}</td>
                        <td className="px-3 py-2">{r.kasBank}</td>
                        <td className="px-3 py-2">{r.tipeBayar}</td>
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
