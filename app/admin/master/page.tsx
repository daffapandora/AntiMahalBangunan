import Link from "next/link";
import { AdminLayout } from "@/components/admin/admin-layout";

const masterMenus = [
  { slug: "kategori", label: "Kategori" },
  { slug: "satuan", label: "Satuan" },
  { slug: "barang", label: "Barang" },
  { slug: "supplier", label: "Supplier" },
  { slug: "customer", label: "Customer" },
  { slug: "relasi", label: "Relasi" },
  { slug: "pegawai", label: "Pegawai" },
  { slug: "kas-bank", label: "Kas & Bank" },
  { slug: "akun", label: "Akun" },
];

export default function MasterDataIndexPage() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Master Data</h1>
          <p className="text-slate-600 mt-1">Pilih modul master data yang ingin dikelola.</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {masterMenus.map((menu) => (
            <Link
              key={menu.slug}
              href={`/admin/master/${menu.slug}`}
              className="rounded-xl border border-slate-200 bg-white px-4 py-4 text-slate-800 font-medium hover:border-orange-400 hover:text-orange-700 transition-colors"
            >
              {menu.label}
            </Link>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
