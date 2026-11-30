"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  Search,
  Plus,
  Edit,
  Shield,
  Loader2,
  Check,
  X,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AdminLayout } from "@/components/admin/admin-layout";

interface User {
  id: number;
  loginId: string;
  namaLogin: string;
  aksesLevel: string;
  status: boolean;
  createdAt: string;
}

const ROLES = ["Manager", "Admin", "Kasir", "Gudang"] as const;

const roleBadgeClass: Record<string, string> = {
  Manager: "bg-purple-100 text-purple-700 border-purple-200",
  Admin: "bg-blue-100 text-blue-700 border-blue-200",
  Kasir: "bg-green-100 text-green-700 border-green-200",
  Gudang: "bg-yellow-100 text-yellow-700 border-yellow-200",
};

function maskLoginId(loginId: string): string {
  if (loginId.length <= 2) return "**";
  if (loginId.length <= 4) return `${loginId.slice(0, 1)}**${loginId.slice(-1)}`;
  return `${loginId.slice(0, 2)}***${loginId.slice(-2)}`;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    loginId: "",
    namaLogin: "",
    password: "",
    aksesLevel: "Kasir" as string,
  });

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (data.success) setUsers(data.data);
    } catch {
      toast.error("Gagal memuat data user");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const openAdd = () => {
    setEditUser(null);
    setForm({ loginId: "", namaLogin: "", password: "", aksesLevel: "Kasir" });
    setDialogOpen(true);
  };

  const openEdit = (user: User) => {
    setEditUser(user);
    setForm({
      loginId: user.loginId,
      namaLogin: user.namaLogin,
      password: "",
      aksesLevel: user.aksesLevel,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.loginId || !form.namaLogin || (!editUser && !form.password)) {
      toast.error("Semua field wajib diisi");
      return;
    }

    setSaving(true);
    try {
      if (editUser) {
        // Update
        const body: Record<string, unknown> = {
          id: editUser.id,
          namaLogin: form.namaLogin,
          aksesLevel: form.aksesLevel,
        };
        if (form.password) body.password = form.password;

        const res = await fetch("/api/admin/users", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (data.success) {
          toast.success("User berhasil diupdate");
          fetchUsers();
          setDialogOpen(false);
        } else {
          toast.error(data.error);
        }
      } else {
        // Create
        const res = await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const data = await res.json();
        if (data.success) {
          toast.success("User berhasil dibuat");
          fetchUsers();
          setDialogOpen(false);
        } else {
          toast.error(data.error);
        }
      }
    } catch {
      toast.error("Gagal menyimpan user");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user: User) => {
    try {
      if (user.status) {
        // Deactivate
        const res = await fetch(`/api/admin/users?id=${user.id}`, { method: "DELETE" });
        const data = await res.json();
        if (data.success) {
          toast.success("User dinonaktifkan");
          fetchUsers();
        } else {
          toast.error(data.error);
        }
      } else {
        // Reactivate
        const res = await fetch("/api/admin/users", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: user.id, status: true }),
        });
        const data = await res.json();
        if (data.success) {
          toast.success("User diaktifkan kembali");
          fetchUsers();
        } else {
          toast.error(data.error);
        }
      }
    } catch {
      toast.error("Gagal mengubah status user");
    }
  };

  const filteredUsers = users.filter(
    (u) =>
      u.loginId.toLowerCase().includes(search.toLowerCase()) ||
      u.namaLogin.toLowerCase().includes(search.toLowerCase()) ||
      u.aksesLevel.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
            <p className="text-sm text-slate-500">Kelola akun pengguna sistem</p>
          </div>
          <Button onClick={openAdd} className="gap-2 bg-orange-600 hover:bg-orange-700">
            <Plus className="h-4 w-4" /> Tambah User
          </Button>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Cari user..."
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                Tidak ada user ditemukan
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b">
                    <tr>
                      <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase">Login ID</th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase">Nama</th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase">Role</th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase">Status</th>
                      <th className="text-right px-4 py-3 text-xs font-medium text-slate-500 uppercase">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs" title="Disamarkan demi keamanan">
                          {maskLoginId(user.loginId)}
                        </td>
                        <td className="px-4 py-3 font-medium">{user.namaLogin}</td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={`text-xs ${roleBadgeClass[user.aksesLevel] || ""}`}>
                            <Shield className="h-3 w-3 mr-1" />
                            {user.aksesLevel}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={user.status ? "default" : "secondary"} className="text-xs">
                            {user.status ? "Aktif" : "Nonaktif"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => openEdit(user)}>
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggleActive(user)}
                              className={user.status ? "text-red-500 hover:text-red-700" : "text-green-500 hover:text-green-700"}
                            >
                              {user.status ? <X className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                            </Button>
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

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editUser ? "Edit User" : "Tambah User Baru"}</DialogTitle>
            <DialogDescription>
              {editUser ? "Update informasi user" : "Buat akun pengguna baru"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">Login ID</label>
              <Input
                value={form.loginId}
                onChange={(e) => setForm({ ...form, loginId: e.target.value })}
                placeholder="contoh: kasir01a"
                disabled={!!editUser}
              />
              {!editUser && (
                <p className="text-xs text-slate-500 mt-1">
                  Minimal 6 karakter, diawali huruf, dan wajib mengandung angka.
                </p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">Nama</label>
              <Input
                value={form.namaLogin}
                onChange={(e) => setForm({ ...form, namaLogin: e.target.value })}
                placeholder="Nama pengguna"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">
                Password {editUser && "(kosongkan jika tidak diubah)"}
              </label>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={editUser ? "••••••••" : "Minimal 8 karakter + huruf besar + angka"}
              />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">Role</label>
              <div className="grid grid-cols-2 gap-2">
                {ROLES.map((role) => (
                  <button
                    key={role}
                    onClick={() => setForm({ ...form, aksesLevel: role })}
                    className={`px-3 py-2 rounded-lg border text-sm font-medium transition-all
                      ${form.aksesLevel === role
                        ? "bg-orange-50 border-orange-300 text-orange-700"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleSave} disabled={saving} className="bg-orange-600 hover:bg-orange-700">
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {editUser ? "Simpan" : "Buat User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
