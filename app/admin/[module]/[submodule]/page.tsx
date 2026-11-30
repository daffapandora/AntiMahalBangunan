import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminLayout } from "@/components/admin/admin-layout";

const moduleConfig: Record<string, { title: string; children: Record<string, string> }> = {
  gudang: {
    title: "Gudang",
    children: {
      mutasi: "Mutasi Antar Barang",
      "stok-opname": "Stok Opname",
    },
  },
  pembelian: {
    title: "Pembelian",
    children: {
      po: "Purchase Order",
      grn: "Penerimaan Barang",
      "faktur-beli": "Faktur Beli",
      retur: "Retur Pembelian",
    },
  },
  penjualan: {
    title: "Penjualan",
    children: {
      so: "Sales Order",
      "faktur-jual": "Faktur Jual",
      "retur-jual": "Retur Jual",
      "pengeluaran-barang": "Pengeluaran Barang",
    },
  },
  keuangan: {
    title: "Keuangan",
    children: {
      "pelunasan-hutang": "Pelunasan Hutang",
      "dp-customer": "DP Customer",
      "pelunasan-piutang": "Pelunasan Piutang",
      "pengeluaran-biaya": "Pengeluaran Biaya",
      "penerimaan-pendapatan": "Penerimaan Pendapatan",
      "mutasi-dana": "Mutasi Dana",
      "cek-giro": "Cek & Giro",
      "tutup-buku": "Tutup Buku",
    },
  },
  laporan: {
    title: "Laporan",
    children: {
      "rekap-stok": "Rekap Stok",
      "kartu-stok": "Kartu Stok",
      "minimal-stok": "Minimal Stok",
      "mutasi-kas": "Mutasi Kas/Bank",
      "umur-hutang": "Umur Hutang",
      "umur-piutang": "Umur Piutang",
      "laba-rugi": "Laba/Rugi",
    },
  },
};

export default async function AdminSubModulePage({
  params,
}: {
  params: Promise<{ module: string; submodule: string }>;
}) {
  const { module, submodule } = await params;

  const config = moduleConfig[module];
  if (!config) {
    notFound();
  }

  const subLabel = config.children[submodule];
  if (!subLabel) {
    notFound();
  }

  return (
    <AdminLayout>
      <div className="max-w-4xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{subLabel}</h1>
          <p className="text-slate-600 mt-1">Module: {config.title}</p>
        </div>

        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-6">
          <p className="text-sm text-orange-900">
            Halaman ini masih dalam tahap pengembangan. Fitur detail untuk modul ini
            akan dirilis bertahap pada update berikutnya.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={`/admin/${module}`}
            className="rounded-lg border border-slate-300 px-4 py-2 text-slate-700 hover:bg-slate-50"
          >
            Kembali ke {config.title}
          </Link>
          <Link
            href="/admin"
            className="rounded-lg bg-slate-800 px-4 py-2 text-white hover:bg-slate-700"
          >
            Ke Dashboard
          </Link>
        </div>
      </div>
    </AdminLayout>
  );
}
