"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Search, Loader2, Edit, Ban, CheckCircle2 } from "lucide-react";
import { AdminLayout } from "@/components/admin/admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface SatuanRow {
  id: number;
  kode: string;
  nama: string;
  konversi: number;
  keterangan: string | null;
  status: boolean;
  createdAt: string;
}

interface SatuanPayload {
  nama: string;
  konversi: string;
  keterangan: string;
}

const initialForm: SatuanPayload = {
  nama: "",
  konversi: "1",
  keterangan: "",
};

export default function MasterSatuanPage() {
  const [data, setData] = useState<SatuanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<"active" | "all">("active");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SatuanRow | null>(null);
  const [form, setForm] = useState<SatuanPayload>(initialForm);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      params.set("active", activeFilter);

      const res = await fetch(`/api/master/satuan?${params.toString()}`);
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal memuat data satuan");
      }

      setData(json.data || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memuat data satuan");
    } finally {
      setLoading(false);
    }
  }, [search, activeFilter]);

  useEffect(() => {
    const id = setTimeout(() => fetchData(), 250);
    return () => clearTimeout(id);
  }, [fetchData]);

  const openCreate = () => {
    setEditing(null);
    setForm(initialForm);
    setDialogOpen(true);
  };

  const openEdit = (row: SatuanRow) => {
    setEditing(row);
    setForm({
      nama: row.nama,
      konversi: String(row.konversi),
      keterangan: row.keterangan ?? "",
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const nama = form.nama.trim();
    const konversi = Number(form.konversi);

    if (!nama) {
      toast.error("Nama satuan wajib diisi");
      return;
    }

    if (!Number.isFinite(konversi) || konversi <= 0) {
      toast.error("Konversi harus lebih dari 0");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nama,
        konversi,
        keterangan: form.keterangan.trim(),
      };

      const res = await fetch("/api/master/satuan", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { id: editing.id, ...payload } : payload),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal menyimpan data satuan");
      }

      toast.success(editing ? "Satuan berhasil diperbarui" : "Satuan berhasil ditambahkan");
      setDialogOpen(false);
      await fetchData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan data satuan");
    } finally {
      setSaving(false);
    }
  };

  const handleSetStatus = async (row: SatuanRow, nextStatus: boolean) => {
    try {
      const res = await fetch("/api/master/satuan", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, status: nextStatus }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal mengubah status satuan");
      }

      toast.success(nextStatus ? "Satuan diaktifkan" : "Satuan dinonaktifkan");
      await fetchData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengubah status satuan");
    }
  };

  const filteredCount = useMemo(() => data.length, [data]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Master Satuan</h1>
            <p className="text-slate-600 mt-1">Kelola satuan barang dan nilai konversinya.</p>
          </div>
          <Button onClick={openCreate} className="gap-2 bg-orange-600 hover:bg-orange-700">
            <Plus className="h-4 w-4" />
            Tambah Satuan
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Filter</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-[1fr_auto]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau kode satuan..."
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={activeFilter === "active" ? "default" : "outline"}
                onClick={() => setActiveFilter("active")}
                className={activeFilter === "active" ? "bg-slate-900 hover:bg-slate-800" : ""}
              >
                Aktif
              </Button>
              <Button
                variant={activeFilter === "all" ? "default" : "outline"}
                onClick={() => setActiveFilter("all")}
                className={activeFilter === "all" ? "bg-slate-900 hover:bg-slate-800" : ""}
              >
                Semua
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Daftar Satuan ({filteredCount})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex justify-center py-14">
                <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
              </div>
            ) : data.length === 0 ? (
              <div className="py-14 text-center text-slate-500">Belum ada data satuan</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium">Kode</th>
                      <th className="px-4 py-3 text-left font-medium">Nama</th>
                      <th className="px-4 py-3 text-left font-medium">Konversi</th>
                      <th className="px-4 py-3 text-left font-medium">Keterangan</th>
                      <th className="px-4 py-3 text-left font-medium">Status</th>
                      <th className="px-4 py-3 text-right font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs">{row.kode}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">{row.nama}</td>
                        <td className="px-4 py-3">{row.konversi}</td>
                        <td className="px-4 py-3 text-slate-600">{row.keterangan || "-"}</td>
                        <td className="px-4 py-3">
                          <Badge variant={row.status ? "default" : "secondary"}>
                            {row.status ? "Aktif" : "Nonaktif"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => openEdit(row)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            {row.status ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-red-600 hover:text-red-700"
                                onClick={() => handleSetStatus(row, false)}
                              >
                                <Ban className="h-4 w-4" />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-green-600 hover:text-green-700"
                                onClick={() => handleSetStatus(row, true)}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Ubah Satuan" : "Tambah Satuan"}</DialogTitle>
            <DialogDescription>
              Isi data satuan dengan benar agar konsisten saat transaksi pembelian dan penjualan.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Nama Satuan</label>
              <Input
                value={form.nama}
                onChange={(e) => setForm((prev) => ({ ...prev, nama: e.target.value }))}
                placeholder="Contoh: SAK"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Konversi</label>
              <Input
                type="number"
                min="0.0001"
                step="0.0001"
                value={form.konversi}
                onChange={(e) => setForm((prev) => ({ ...prev, konversi: e.target.value }))}
              />
              <p className="mt-1 text-xs text-slate-500">Nilai dasar konversi untuk multi-satuan barang.</p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Keterangan</label>
              <Input
                value={form.keterangan}
                onChange={(e) => setForm((prev) => ({ ...prev, keterangan: e.target.value }))}
                placeholder="Opsional"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button onClick={handleSave} disabled={saving} className="bg-orange-600 hover:bg-orange-700">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? "Simpan" : "Tambah"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
