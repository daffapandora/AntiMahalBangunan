import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminLayout } from "@/components/admin/admin-layout";

const moduleConfig: Record<string, { title: string; children: Array<{ slug: string; label: string }> }> = {
  gudang: {
    title: "Gudang",
    children: [
      { slug: "mutasi", label: "Mutasi Antar Barang" },
      { slug: "stok-opname", label: "Stok Opname" },
    ],
  },
  pembelian: {
    title: "Pembelian",
    children: [
      { slug: "po", label: "Purchase Order" },
      { slug: "grn", label: "Penerimaan Barang" },
      { slug: "faktur-beli", label: "Faktur Beli" },
      { slug: "retur", label: "Retur Pembelian" },
    ],
  },
  penjualan: {
    title: "Penjualan",
    children: [
      { slug: "so", label: "Sales Order" },
      { slug: "faktur-jual", label: "Faktur Jual" },
      { slug: "retur-jual", label: "Retur Jual" },
      { slug: "pengeluaran-barang", label: "Pengeluaran Barang" },
    ],
  },
  keuangan: {
    title: "Keuangan",
    children: [
      { slug: "pelunasan-hutang", label: "Pelunasan Hutang" },
      { slug: "dp-customer", label: "DP Customer" },
      { slug: "pelunasan-piutang", label: "Pelunasan Piutang" },
      { slug: "pengeluaran-biaya", label: "Pengeluaran Biaya" },
      { slug: "penerimaan-pendapatan", label: "Penerimaan Pendapatan" },
      { slug: "mutasi-dana", label: "Mutasi Dana" },
      { slug: "cek-giro", label: "Cek & Giro" },
      { slug: "tutup-buku", label: "Tutup Buku" },
    ],
  },
  laporan: {
    title: "Laporan",
    children: [
      { slug: "rekap-stok", label: "Rekap Stok" },
      { slug: "kartu-stok", label: "Kartu Stok" },
      { slug: "minimal-stok", label: "Minimal Stok" },
      { slug: "mutasi-kas", label: "Mutasi Kas/Bank" },
      { slug: "umur-hutang", label: "Umur Hutang" },
      { slug: "umur-piutang", label: "Umur Piutang" },
      { slug: "laba-rugi", label: "Laba/Rugi" },
    ],
  },
};

export default async function AdminModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module } = await params;

  if (module === "reports") {
    redirect("/admin/reports");
  }
  if (module === "inventory") {
    redirect("/admin/inventory");
  }
  if (module === "transactions") {
    redirect("/admin/transactions");
  }
  if (module === "settings") {
    redirect("/admin/settings");
  }
  if (module === "users") {
    redirect("/admin/users");
  }

  const config = moduleConfig[module];
  if (!config) {
    notFound();
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{config.title}</h1>
          <p className="text-slate-600 mt-1">Pilih sub-menu untuk membuka modul {config.title.toLowerCase()}.</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {config.children.map((item) => (
            <Link
              key={item.slug}
              href={`/admin/${module}/${item.slug}`}
              className="rounded-xl border border-slate-200 bg-white px-4 py-4 text-slate-800 font-medium hover:border-orange-400 hover:text-orange-700 transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
