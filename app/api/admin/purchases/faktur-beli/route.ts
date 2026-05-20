import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { createAuditLog } from '@/lib/audit'
import { generateNomorDokumen } from '@/lib/nomor-dokumen'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const statusBayar = searchParams.get('statusBayar')
  const supplierId = searchParams.get('supplierId')

  const where: any = {}
  if (statusBayar) where.statusBayar = statusBayar
  if (supplierId) where.supplierId = parseInt(supplierId)

  const [data, total] = await Promise.all([
    db.fakturBeli.findMany({
      where,
      include: {
        supplier: { select: { id: true, nama: true } },
        grn: { select: { id: true, nomor: true } },
        pelunasanDetail: { include: { ph: { select: { nomor: true, tanggal: true, total: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.fakturBeli.count({ where }),
  ])

  return NextResponse.json({ data, total, page, limit })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { grnId, supplierId, subtotal, keterangan } = body

  if (!supplierId || !subtotal) {
    return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 })
  }

  const nomor = await generateNomorDokumen('FB')

  const fb = await db.fakturBeli.create({
    data: {
      nomor,
      tanggal: new Date(),
      grnId: grnId || null,
      supplierId,
      subtotal,
      total: subtotal,
      statusBayar: 'Belum',
      keterangan,
      userId: (session.user as any).id,
    },
    include: { supplier: true },
  })

  await createAuditLog({
    userId: (session.user as any).id,
    action: 'CREATE',
    tableName: 'faktur_beli',
    recordId: fb.id.toString(),
    newData: fb,
  })

  return NextResponse.json(fb, { status: 201 })
}
