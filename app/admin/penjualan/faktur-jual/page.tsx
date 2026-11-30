"use client";

import { AdminLayout } from "@/components/admin/admin-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Construction } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function FakturJualPage() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
              Faktur Jual
              <span className="text-xs bg-orange-100 text-orange-700 font-semibold px-2 py-1 rounded-full border border-orange-200">
                PROTOTYPE
              </span>
            </h1>
            <p className="mt-1 text-slate-600">Pembuatan faktur baru untuk transaksi penjualan kredit maupun tunai di back-office.</p>
          </div>
          <Button disabled className="bg-slate-300">Buat Faktur Jual</Button>
        </div>

        <Card className="border-dashed border-2 border-slate-300 bg-slate-50">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="rounded-full bg-slate-200 p-3 mb-4">
              <Construction className="h-8 w-8 text-slate-500" />
            </div>
            <h2 className="text-lg font-semibold text-slate-700">Modul Belum Aktif</h2>
            <p className="text-slate-500 text-sm max-w-md mt-2">
              Modul Faktur Jual sedang dalam antrian pengembangan (High Priority). Saat ini, pencatatan penjualan hanya dilakukan via Kasir POS.
            </p>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
