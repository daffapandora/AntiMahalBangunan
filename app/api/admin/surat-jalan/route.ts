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
  const status = searchParams.get('status') || ''

  const where: any = {}
  if (status) where.status = status

  const [data, total] = await Promise.all([
    db.suratJalan.findMany({
      where,
      include: {
        fakturJual: {
          select: { id: true, nomor: true },
          include: { customer: { select: { id: true, nama: true, alamat: true } } } as any,
        },
        items: { include: { barang: { select: { kode: true, nama: true } }, satuan: { select: { nama: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.suratJalan.count({ where }),
  ])

  return NextResponse.json({ data, total, page, limit })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { fakturJualId, tanggal, alamatTujuan, namaSupir, kendaraan, keterangan, items } = body

  if (!fakturJualId || !tanggal || !items?.length) {
    return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 })
  }

  const nomor = await generateNomorDokumen('SJ')

  const sj = await db.suratJalan.create({
    data: {
      nomor,
      tanggal: new Date(tanggal),
      fakturJualId,
      alamatTujuan,
      namaSupir,
      kendaraan,
      status: 'Disiapkan',
      keterangan,
      userId: (session.user as any).id,
      items: {
        create: items.map((i: any) => ({
          barangId: i.barangId,
          satuanId: i.satuanId,
          qty: i.qty,
          keterangan: i.keterangan || '',
        })),
      },
    },
    include: { items: true },
  })

  await createAuditLog({
    userId: (session.user as any).id,
    action: 'CREATE',
    tableName: 'surat_jalan',
    recordId: sj.id.toString(),
    newData: sj,
  })

  return NextResponse.json(sj, { status: 201 })
}
