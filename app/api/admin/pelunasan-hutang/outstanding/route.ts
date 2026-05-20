import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const faktur = await db.fakturBeli.findMany({
    where: { statusBayar: { in: ['Belum', 'Sebagian'] } },
    include: {
      supplier: { select: { id: true, kode: true, nama: true, top: true } },
      pelunasanDetail: { select: { nominal: true } },
    },
    orderBy: { createdAt: 'asc' },
  })

  const result = faktur.map((f) => {
    const totalDibayar = f.pelunasanDetail.reduce((sum, d) => sum + Number(d.nominal), 0)
    const sisa = Number(f.total) - totalDibayar
    const jatuhTempo = new Date(f.createdAt)
    jatuhTempo.setDate(jatuhTempo.getDate() + (f.supplier.top || 30))
    const isOverdue = jatuhTempo < new Date()
    return {
      id: f.id,
      nomor: f.nomor,
      tanggal: f.createdAt,
      supplier: f.supplier,
      total: Number(f.total),
      totalDibayar,
      sisa,
      jatuhTempo,
      isOverdue,
      statusBayar: f.statusBayar,
    }
  })

  return NextResponse.json(result)
}
