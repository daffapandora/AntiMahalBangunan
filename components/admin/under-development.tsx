import { AdminLayout } from "@/components/admin/admin-layout";
import { Construction } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export function UnderDevelopment({ title, description }: { title: string; description?: string }) {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
          {description && <p className="mt-1 text-slate-600">{description}</p>}
        </div>

        <Card className="border-dashed border-2 border-slate-300 bg-slate-50/50">
          <CardContent className="flex flex-col items-center justify-center py-24 text-center">
            <div className="rounded-full bg-slate-100 p-4 mb-4">
              <Construction className="h-12 w-12 text-slate-400" />
            </div>
            <h2 className="text-xl font-semibold text-slate-800 mb-2">Modul Sedang Dikembangkan</h2>
            <p className="text-slate-500 max-w-sm">
              Halaman ini masih dalam tahap konstruksi dan belum siap untuk digunakan di production.
              Silakan periksa kembali di rilis mendatang.
            </p>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
