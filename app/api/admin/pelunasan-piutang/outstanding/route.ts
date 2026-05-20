import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const customerId = searchParams.get('customerId')

  const where: any = {
    tipeBayar: 'Piutang',
    statusBayar: { in: ['Belum', 'Sebagian'] },
  }
  if (customerId) where.customerId = parseInt(customerId)

  const faktur = await db.fakturJual.findMany({
    where,
    include: {
      customer: { select: { id: true, kode: true, nama: true } },
      pelunasanDetail: { select: { nominal: true } },
    },
    orderBy: { tglJatuhTempo: 'asc' },
  })

  const result = faktur.map((f) => {
    const totalDibayar = f.pelunasanDetail.reduce((sum, d) => sum + Number(d.nominal), 0)
    const sisa = Number(f.total) - totalDibayar
    const isOverdue = f.tglJatuhTempo ? new Date(f.tglJatuhTempo) < new Date() : false
    return {
      id: f.id,
      nomor: f.nomor,
      tanggal: f.tanggal,
      customer: f.customer,
      total: Number(f.total),
      totalDibayar,
      sisa,
      tglJatuhTempo: f.tglJatuhTempo,
      isOverdue,
      statusBayar: f.statusBayar,
    }
  })

  return NextResponse.json(result)
}
