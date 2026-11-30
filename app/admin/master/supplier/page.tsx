"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "@/components/admin/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface Supplier {
  id: number;
  kode: string;
  nama: string;
  alamat: string | null;
  top: number;
  noTelp1: string | null;
  status: boolean;
}

export default function MasterSupplierPage() {
  const [rows, setRows] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState("");
  const [activeOnly, setActiveOnly] = useState(true);
  const [form, setForm] = useState({ nama: "", alamat: "", noTelp1: "", top: "30" });

  const fetchRows = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      params.set("active", activeOnly ? "active" : "all");
      const res = await fetch(`/api/master/supplier?${params.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Gagal memuat supplier");
      setRows(json.data || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memuat supplier");
    } finally {
      setLoading(false);
    }
  }, [q, activeOnly]);

  useEffect(() => {
    const id = setTimeout(() => fetchRows(), 250);
    return () => clearTimeout(id);
  }, [fetchRows]);

  const save = async () => {
    const top = Number(form.top);
    if (!form.nama.trim()) return toast.error("Nama supplier wajib diisi");
    
    if (form.noTelp1.trim() && !/^[0-9+\-\s]{8,15}$/.test(form.noTelp1)) {
      return toast.error("Format No Telp tidak valid (8-15 digit karakter khusus + - spasi)");
    }
    
    if (!Number.isInteger(top) || top < 0 || top > 365) {
      return toast.error("TOP harus berupa hari antara 0 sampai 365");
    }

    setSaving(true);
    try {
      const res = await fetch("/api/master/supplier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: form.nama,
          alamat: form.alamat,
          noTelp1: form.noTelp1,
          top,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Gagal menyimpan supplier");
      toast.success("Supplier berhasil ditambahkan");
      setForm({ nama: "", alamat: "", noTelp1: "", top: "30" });
      await fetchRows();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan supplier");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (row: Supplier) => {
    try {
      const res = await fetch("/api/master/supplier", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, status: !row.status }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Gagal update status");
      toast.success("Status supplier diperbarui");
      await fetchRows();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal update status");
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Master Supplier</h1>
          <p className="mt-1 text-slate-600">CRUD supplier dengan TOP dan kontak utama.</p>
        </div>

        <Card>
          <CardHeader><CardTitle>Tambah Supplier</CardTitle></CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            <Input placeholder="Nama supplier" value={form.nama} onChange={(e) => setForm((p) => ({ ...p, nama: e.target.value }))} />
            <Input placeholder="No Telp" value={form.noTelp1} onChange={(e) => setForm((p) => ({ ...p, noTelp1: e.target.value }))} />
            <Input placeholder="Alamat" value={form.alamat} onChange={(e) => setForm((p) => ({ ...p, alamat: e.target.value }))} />
            <Input type="number" min="0" placeholder="TOP (hari)" value={form.top} onChange={(e) => setForm((p) => ({ ...p, top: e.target.value }))} />
            <Button className="bg-orange-600 hover:bg-orange-700 md:col-span-2" onClick={save} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Tambah Supplier
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Daftar Supplier</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input placeholder="Cari supplier" value={q} onChange={(e) => setQ(e.target.value)} />
              <Button variant="outline" onClick={() => setActiveOnly((p) => !p)}>{activeOnly ? "Aktif" : "Semua"}</Button>
            </div>
            {loading ? (
              <div className="py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-orange-600" /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left">Kode</th>
                      <th className="px-3 py-2 text-left">Nama</th>
                      <th className="px-3 py-2 text-left">TOP</th>
                      <th className="px-3 py-2 text-left">Kontak</th>
                      <th className="px-3 py-2 text-left">Status</th>
                      <th className="px-3 py-2 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rows.map((row) => (
                      <tr key={row.id}>
                        <td className="px-3 py-2 font-mono text-xs">{row.kode}</td>
                        <td className="px-3 py-2 font-medium">{row.nama}</td>
                        <td className="px-3 py-2">{row.top} hari</td>
                        <td className="px-3 py-2">{row.noTelp1 || "-"}</td>
                        <td className="px-3 py-2"><Badge variant={row.status ? "default" : "secondary"}>{row.status ? "Aktif" : "Nonaktif"}</Badge></td>
                        <td className="px-3 py-2 text-right">
                          <Button variant="ghost" size="sm" onClick={() => toggleStatus(row)}>{row.status ? "Nonaktifkan" : "Aktifkan"}</Button>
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
