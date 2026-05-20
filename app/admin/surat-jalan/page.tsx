'use client'

import { useState, useEffect } from 'react'

type SuratJalan = {
  id: number
  nomor: string
  tanggal: string
  status: string
  alamatTujuan: string
  namaSupir: string
  kendaraan: string
  fakturJual: { nomor: string; customer: { nama: string } }
  items: { qty: number; barang: { nama: string }; satuan: { nama: string } }[]
}

const STATUS_COLORS: Record<string, string> = {
  Disiapkan: 'bg-gray-100 text-gray-700',
  Dikirim: 'bg-blue-100 text-blue-700',
  Sampai: 'bg-green-100 text-green-700',
  Selesai: 'bg-emerald-100 text-emerald-700',
  Batal: 'bg-red-100 text-red-700',
}

const STATUS_NEXT: Record<string, string> = {
  Disiapkan: 'Dikirim',
  Dikirim: 'Sampai',
  Sampai: 'Selesai',
}

export default function SuratJalanPage() {
  const [data, setData] = useState<SuratJalan[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')

  const fetchData = async () => {
    setLoading(true)
    const params = new URLSearchParams({ limit: '30', ...(statusFilter && { status: statusFilter }) })
    const res = await fetch(`/api/admin/surat-jalan?${params}`)
    const json = await res.json()
    setData(json.data || [])
    setLoading(false)
  }

  useEffect(() => { fetchData() }, [statusFilter])

  const updateStatus = async (id: number, status: string) => {
    await fetch(`/api/admin/surat-jalan/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    fetchData()
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Surat Jalan & Pengiriman</h1>
          <p className="text-sm text-gray-500 mt-1">Kelola status pengiriman barang ke customer</p>
        </div>
        <a
          href="/admin/surat-jalan/new"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          + Buat Surat Jalan
        </a>
      </div>

      {/* Filter status */}
      <div className="flex gap-2 flex-wrap">
        {['', 'Disiapkan', 'Dikirim', 'Sampai', 'Selesai'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition ${
              statusFilter === s
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'
            }`}
          >
            {s || 'Semua'}
          </button>
        ))}
      </div>

      {/* Cards */}
      {loading ? (
        <div className="grid grid-cols-1 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse">
              <div className="h-4 bg-gray-100 rounded w-1/3 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <span className="text-5xl">🚚</span>
          <p className="text-gray-500 mt-3">Belum ada surat jalan</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.map((sj) => (
            <div key={sj.id} className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold text-blue-700">{sj.nomor}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[sj.status]}`}>
                      {sj.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    {sj.fakturJual?.customer?.nama} — {sj.alamatTujuan || 'Alamat belum diisi'}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Supir: {sj.namaSupir || '-'} • Kendaraan: {sj.kendaraan || '-'} •{' '}
                    {new Date(sj.tanggal).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {sj.items.map((item, i) => (
                      <span key={i} className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded">
                        {item.barang.nama} {item.qty} {item.satuan.nama}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  {STATUS_NEXT[sj.status] && (
                    <button
                      onClick={() => updateStatus(sj.id, STATUS_NEXT[sj.status])}
                      className="bg-blue-600 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-blue-700"
                    >
                      → {STATUS_NEXT[sj.status]}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
