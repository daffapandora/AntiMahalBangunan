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
  const search = searchParams.get('search') || ''
  const status = searchParams.get('status') || ''
  const supplierId = searchParams.get('supplierId')

  const where: any = {}
  if (search) {
    where.OR = [
      { nomor: { contains: search, mode: 'insensitive' } },
      { supplier: { nama: { contains: search, mode: 'insensitive' } } },
    ]
  }
  if (status) where.status = status
  if (supplierId) where.supplierId = parseInt(supplierId)

  const [data, total] = await Promise.all([
    db.purchaseOrder.findMany({
      where,
      include: {
        supplier: { select: { id: true, kode: true, nama: true } },
        details: {
          include: {
            barang: { select: { id: true, kode: true, nama: true } },
            satuan: { select: { id: true, nama: true } },
          },
        },
        _count: { select: { penerimaanBarang: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.purchaseOrder.count({ where }),
  ])

  return NextResponse.json({ data, total, page, limit })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { supplierId, tanggal, keterangan, details } = body

  if (!supplierId || !tanggal || !details?.length) {
    return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 })
  }

  const nomor = await generateNomorDokumen('PO')

  let subtotal = 0
  const detailData = details.map((d: any) => {
    const total = d.qty * d.harga * (1 - (d.diskon || 0) / 100)
    subtotal += total
    return {
      barangId: d.barangId,
      satuanId: d.satuanId,
      qty: d.qty,
      harga: d.harga,
      diskon: d.diskon || 0,
      total,
    }
  })

  const po = await db.purchaseOrder.create({
    data: {
      nomor,
      tanggal: new Date(tanggal),
      supplierId,
      subtotal,
      diskon: body.diskon || 0,
      total: subtotal - (body.diskon || 0),
      keterangan,
      userId: (session.user as any).id,
      details: { create: detailData },
    },
    include: { supplier: true, details: true },
  })

  await createAuditLog({
    userId: (session.user as any).id,
    action: 'CREATE',
    tableName: 'purchase_order',
    recordId: po.id.toString(),
    newData: po,
  })

  return NextResponse.json(po, { status: 201 })
}
