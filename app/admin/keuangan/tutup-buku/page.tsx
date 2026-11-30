"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";

interface Row { id: number; periode: string; tanggalTutup: string; status: string; user: string; }

function currentPeriod(): string {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function TutupBukuPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [periode, setPeriode] = useState(currentPeriod());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/keuangan/tutup-buku");
      const json = await res.json();
      if (json.success) setRows(json.data || []);
    } catch {
      toast.error("Gagal memuat data tutup buku");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const closePeriod = async () => {
    if (!/^(20\d{2})(0[1-9]|1[0-2])$/.test(periode)) {
      return toast.error("Format periode harus YYYYMM (contoh: 202603)");
    }
    
    // Konfirmasi ganda menghindari klik tidak disengaja (Vulnerability ISSUE-02)
    const promptValue = window.prompt(`Ketik "${periode}" untuk konfirmasi Tutup Buku periode ini. Aksi ini tidak bisa dibatalkan!`);
    if (promptValue !== periode) {
      return toast.error("Konfirmasi dibatalkan atau periode tidak cocok.");
    }

    setSaving(true);
    try {
      const res = await fetch("/api/keuangan/tutup-buku", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periode }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Gagal tutup buku");
      toast.success("Periode berhasil ditutup");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal tutup buku");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Tutup Buku</h1>
          <p className="mt-1 text-slate-600">Hanya Manager dapat menutup periode akuntansi.</p>
        </div>

        <Card>
          <CardHeader><CardTitle>Tutup Periode</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Input value={periode} onChange={(e) => setPeriode(e.target.value)} placeholder="YYYYMM" maxLength={6} />
            <Button className="bg-red-600 hover:bg-red-700" onClick={closePeriod} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Tutup Buku Sekarang"}
            </Button>
            <p className="text-xs text-slate-500">Contoh: 202603 untuk Maret 2026.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Riwayat Tutup Buku</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Loader2 className="h-6 w-6 animate-spin text-orange-600" /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left">Periode</th>
                      <th className="px-3 py-2 text-left">Tanggal Tutup</th>
                      <th className="px-3 py-2 text-left">Status</th>
                      <th className="px-3 py-2 text-left">User</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-3 py-8 text-center text-slate-500">
                          Belum ada riwayat tutup buku.
                        </td>
                      </tr>
                    ) : (
                      rows.map((r) => (
                        <tr key={r.id}>
                          <td className="px-3 py-2 font-mono">{r.periode}</td>
                          <td className="px-3 py-2">{formatDate(r.tanggalTutup)}</td>
                          <td className="px-3 py-2">{r.status}</td>
                          <td className="px-3 py-2">{r.user}</td>
                        </tr>
                      ))
                    )}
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
