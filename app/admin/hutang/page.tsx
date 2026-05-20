'use client'

import { useState, useEffect } from 'react'

type OutstandingItem = {
  id: number
  nomor: string
  tanggal: string
  supplier: { id: number; nama: string; top: number }
  total: number
  totalDibayar: number
  sisa: number
  jatuhTempo: string
  isOverdue: boolean
  statusBayar: string
}

export default function HutangPage() {
  const [data, setData] = useState<OutstandingItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/pelunasan-hutang/outstanding')
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false) })
  }, [])

  const fmt = (n: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)

  const totalOutstanding = data.reduce((s, d) => s + d.sisa, 0)
  const jatuhTempoMingguIni = data.filter((d) => {
    const diff = (new Date(d.jatuhTempo).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    return diff <= 7 && diff >= 0
  }).length

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Hutang Supplier</h1>
          <p className="text-sm text-gray-500 mt-1">Pantau tagihan ke supplier dan catat pembayaran</p>
        </div>
        <a
          href="/admin/hutang/bayar"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          + Catat Pembayaran
        </a>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Total Hutang</p>
          <p className="text-xl font-bold text-gray-900 mt-1">{fmt(totalOutstanding)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Jumlah Tagihan</p>
          <p className="text-xl font-bold text-gray-900 mt-1">{data.length}</p>
        </div>
        <div className={`rounded-xl border p-4 ${jatuhTempoMingguIni > 0 ? 'bg-orange-50 border-orange-200' : 'bg-white border-gray-200'}`}>
          <p className="text-sm text-gray-500">Jatuh Tempo Minggu Ini</p>
          <p className={`text-xl font-bold mt-1 ${jatuhTempoMingguIni > 0 ? 'text-orange-600' : 'text-gray-900'}`}>
            {jatuhTempoMingguIni} tagihan
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-600">No. Faktur</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Supplier</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">TOP (hari)</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Jatuh Tempo</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Total</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Terbayar</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Sisa</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 8 }).map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-4 bg-gray-100 rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-4xl">✅</span>
                    <p>Tidak ada hutang outstanding</p>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((item) => (
                <tr key={item.id} className={`hover:bg-gray-50 ${item.isOverdue ? 'bg-red-50/40' : ''}`}>
                  <td className="px-4 py-3 font-mono text-blue-700">{item.nomor}</td>
                  <td className="px-4 py-3 font-medium">{item.supplier.nama}</td>
                  <td className="px-4 py-3 text-center text-gray-500">{item.supplier.top} hari</td>
                  <td className="px-4 py-3">
                    <span className={item.isOverdue ? 'text-red-600 font-medium' : 'text-gray-600'}>
                      {new Date(item.jatuhTempo).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                      {item.isOverdue && ' ⚠️'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">{fmt(item.total)}</td>
                  <td className="px-4 py-3 text-right text-green-600">{fmt(item.totalDibayar)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-red-600">{fmt(item.sisa)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      item.statusBayar === 'Lunas' ? 'bg-green-100 text-green-700' :
                      item.isOverdue ? 'bg-red-100 text-red-700' :
                      'bg-orange-100 text-orange-700'
                    }`}>
                      {item.isOverdue ? 'Overdue' : item.statusBayar}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
