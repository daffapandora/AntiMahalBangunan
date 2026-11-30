import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminLayout } from "@/components/admin/admin-layout";

const moduleLabels: Record<string, string> = {
  kategori: "Kategori",
  satuan: "Satuan",
  barang: "Barang",
  supplier: "Supplier",
  customer: "Customer",
  relasi: "Relasi",
  pegawai: "Pegawai",
  "kas-bank": "Kas & Bank",
  akun: "Akun",
};

export default async function MasterModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module } = await params;

  if (!(module in moduleLabels)) {
    notFound();
  }

  // Existing implemented CRUD currently lives in /admin/inventory.
  if (module === "barang") {
    redirect("/admin/inventory");
  }

  return (
    <AdminLayout>
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Master {moduleLabels[module]}</h1>
          <p className="text-slate-600 mt-1">Modul ini sedang dalam proses pengembangan.</p>
        </div>

        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-5">
          <p className="text-sm text-orange-900">
            Fitur <span className="font-semibold">{moduleLabels[module]}</span> belum tersedia penuh.
            Gunakan modul yang sudah aktif untuk operasional harian sambil menunggu rilis berikutnya.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/master"
            className="rounded-lg border border-slate-300 px-4 py-2 text-slate-700 hover:bg-slate-50"
          >
            Kembali ke Master Data
          </Link>
          <Link
            href="/admin/inventory"
            className="rounded-lg bg-slate-800 px-4 py-2 text-white hover:bg-slate-700"
          >
            Buka Inventory
          </Link>
        </div>
      </div>
    </AdminLayout>
  );
}
