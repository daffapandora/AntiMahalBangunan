"use client";

import { useState } from "react";
import {
  Search,
  Plus,
  Edit,
  Trash2,
  UserCircle,
  Shield,
  Key,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";
import { AdminLayout } from "@/components/admin/admin-layout";
import { Role } from "@/lib/types";

// Dummy user data
const users = [
  {
    id: "1",
    name: "Admin",
    username: "admin",
    email: "admin@store.com",
    role: Role.ADMIN,
    status: "Active",
    lastLogin: "15 Des 2025, 16:00",
    createdAt: "1 Jan 2025",
  },
  {
    id: "2",
    name: "Siti Nurhaliza",
    username: "siti",
    email: "siti@store.com",
    role: Role.CASHIER,
    status: "Active",
    lastLogin: "15 Des 2025, 15:45",
    createdAt: "5 Jan 2025",
  },
  {
    id: "3",
    name: "Budi Santoso",
    username: "budi",
    email: "budi@store.com",
    role: Role.CASHIER,
    status: "Active",
    lastLogin: "15 Des 2025, 14:30",
    createdAt: "5 Jan 2025",
  },
  {
    id: "4",
    name: "Andi Wijaya",
    username: "andi",
    email: "andi@store.com",
    role: Role.CASHIER,
    status: "Active",
    lastLogin: "15 Des 2025, 13:00",
    createdAt: "10 Jan 2025",
  },
  {
    id: "5",
    name: "Dewi Lestari",
    username: "dewi",
    email: "dewi@store.com",
    role: Role.CASHIER,
    status: "Inactive",
    lastLogin: "10 Des 2025, 17:00",
    createdAt: "8 Jan 2025",
  },
];

export default function UsersPage() {
  const [searchQuery, setSearchQuery] = useState("");

  const handleAddUser = () => {
    alert("Add User: Form untuk menambah user baru dengan role ADMIN/CASHIER");
  };

  const handleEditUser = (user: any) => {
    alert(`Edit User: ${user.name}\nUpdate nama, username, role`);
  };

  const handleResetPassword = (user: any) => {
    if (confirm(`Reset password untuk ${user.name}?`)) {
      alert("Password telah direset ke default");
    }
  };

  const handleDeleteUser = (user: any) => {
    if (confirm(`Hapus user ${user.name}?`)) {
      alert("User telah dihapus");
    }
  };

  // Calculate stats
  const stats = {
    totalUsers: users.length,
    admins: users.filter((u) => u.role === Role.ADMIN).length,
    cashiers: users.filter((u) => u.role === Role.CASHIER).length,
    activeUsers: users.filter((u) => u.status === "Active").length,
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              User Management
            </h1>
            <p className="text-slate-600 mt-1">
              Manage staff accounts and permissions
            </p>
          </div>
          <Button 
            className="gap-2 bg-orange-600 hover:bg-orange-700"
            onClick={handleAddUser}
          >
            <Plus className="h-4 w-4" />
            Add User
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-l-4 border-l-blue-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Total Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {stats.totalUsers}
              </div>
              <p className="text-xs text-slate-500 mt-1">Registered accounts</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-purple-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Administrators
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {stats.admins}
              </div>
              <p className="text-xs text-slate-500 mt-1">Admin accounts</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-orange-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Cashiers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {stats.cashiers}
              </div>
              <p className="text-xs text-slate-500 mt-1">Cashier accounts</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Active Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">
                {stats.activeUsers}
              </div>
              <p className="text-xs text-slate-500 mt-1">Currently active</p>
            </CardContent>
          </Card>
        </div>

        {/* Users Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>All Users</CardTitle>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search users..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent w-64 text-slate-900"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-y border-slate-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      Username
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      Last Login
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {users.map((user) => (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                            <UserCircle className="h-6 w-6 text-orange-600" />
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">
                              {user.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              ID: {user.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-slate-900">
                          {user.username}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-slate-600">
                          {user.email}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <Badge
                          variant={
                            user.role === Role.ADMIN ? "default" : "secondary"
                          }
                          className={
                            user.role === Role.ADMIN
                              ? "bg-purple-600"
                              : ""
                          }
                        >
                          {user.role === Role.ADMIN ? (
                            <Shield className="h-3 w-3 mr-1" />
                          ) : (
                            <UserCircle className="h-3 w-3 mr-1" />
                          )}
                          {user.role}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <Badge
                          variant={
                            user.status === "Active" ? "success" : "secondary"
                          }
                        >
                          {user.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-slate-600">
                          {user.lastLogin}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            onClick={() => handleEditUser(user)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                            onClick={() => handleResetPassword(user)}
                          >
                            <Key className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                            disabled={user.role === Role.ADMIN}
                            onClick={() => handleDeleteUser(user)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
