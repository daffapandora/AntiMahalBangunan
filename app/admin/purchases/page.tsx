'use client'

import { useState, useEffect } from 'react'

type PO = {
  id: number
  nomor: string
  tanggal: string
  supplier: { nama: string }
  total: number
  status: string
  _count: { penerimaanBarang: number }
}

const STATUS_COLORS: Record<string, string> = {
  Baru: 'bg-blue-100 text-blue-800',
  TerimaSebagian: 'bg-yellow-100 text-yellow-800',
  TerimaSemua: 'bg-green-100 text-green-800',
  Batal: 'bg-red-100 text-red-800',
  Tutup: 'bg-gray-100 text-gray-800',
}

export default function PurchasesPage() {
  const [pos, setPOs] = useState<PO[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)

  const fetchPOs = async () => {
    setLoading(true)
    const params = new URLSearchParams({
      page: page.toString(),
      limit: '20',
      ...(search && { search }),
      ...(statusFilter && { status: statusFilter }),
    })
    const res = await fetch(`/api/admin/purchases?${params}`)
    const data = await res.json()
    setPOs(data.data || [])
    setTotal(data.total || 0)
    setLoading(false)
  }

  useEffect(() => { fetchPOs() }, [page, search, statusFilter])

  const fmt = (n: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pembelian Supplier</h1>
          <p className="text-sm text-gray-500 mt-1">Kelola Purchase Order, penerimaan barang, dan faktur beli</p>
        </div>
        <a
          href="/admin/purchases/new"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          + Buat PO Baru
        </a>
      </div>

      {/* Filter */}
      <div className="flex gap-3">
        <input
          type="text"
          placeholder="Cari nomor PO atau supplier..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none"
        >
          <option value="">Semua Status</option>
          <option value="Baru">Baru</option>
          <option value="TerimaSebagian">Terima Sebagian</option>
          <option value="TerimaSemua">Terima Semua</option>
          <option value="Batal">Batal</option>
        </select>
      </div>

      {/* Tabel */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-600">No. PO</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Tanggal</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Supplier</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Total</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">Status</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">Penerimaan</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-4 bg-gray-100 rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : pos.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-4xl">📦</span>
                    <p>Belum ada Purchase Order</p>
                    <a href="/admin/purchases/new" className="text-blue-600 text-sm underline">Buat PO pertama</a>
                  </div>
                </td>
              </tr>
            ) : (
              pos.map((po) => (
                <tr key={po.id} className="hover:bg-gray-50 transition">
                  <td className="px-4 py-3 font-mono font-medium text-blue-700">{po.nomor}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(po.tanggal).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="px-4 py-3 font-medium">{po.supplier.nama}</td>
                  <td className="px-4 py-3 text-right font-semibold">{fmt(po.total)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[po.status] || 'bg-gray-100 text-gray-700'}`}>
                      {po.status.replace('Terima', 'Terima ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center text-gray-600">
                    {po._count.penerimaanBarang} GRN
                  </td>
                  <td className="px-4 py-3 text-center">
                    <a href={`/admin/purchases/${po.id}`} className="text-blue-600 hover:underline text-xs mr-3">Detail</a>
                    {po.status === 'Baru' || po.status === 'TerimaSebagian' ? (
                      <a href={`/admin/purchases/${po.id}/receive`} className="text-green-600 hover:underline text-xs">Terima Barang</a>
                    ) : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {total > 20 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">{total} total PO</p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 text-sm border rounded disabled:opacity-40"
              >
                ← Sebelumnya
              </button>
              <span className="px-3 py-1 text-sm">Halaman {page}</span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page * 20 >= total}
                className="px-3 py-1 text-sm border rounded disabled:opacity-40"
              >
                Berikutnya →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
