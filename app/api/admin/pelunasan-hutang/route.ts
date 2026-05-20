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
  const supplierId = searchParams.get('supplierId')

  const where: any = {}
  if (supplierId) where.supplierId = parseInt(supplierId)

  const [data, total] = await Promise.all([
    db.pelunasanHutang.findMany({
      where,
      include: {
        supplier: { select: { id: true, kode: true, nama: true } },
        kasBank: { select: { id: true, nama: true } },
        details: {
          include: {
            fakturBeli: { select: { id: true, nomor: true, total: true, statusBayar: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.pelunasanHutang.count({ where }),
  ])

  return NextResponse.json({ data, total, page, limit })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { supplierId, kasBankId, details, biaya, pendapatan, keterangan } = body

  if (!supplierId || !kasBankId || !details?.length) {
    return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 })
  }

  const nomor = await generateNomorDokumen('PH')
  const subtotal = details.reduce((sum: number, d: any) => sum + d.nominal, 0)
  const total = subtotal + (biaya || 0) - (pendapatan || 0)

  const ph = await db.$transaction(async (tx) => {
    const ph = await tx.pelunasanHutang.create({
      data: {
        nomor,
        tanggal: new Date(),
        supplierId,
        kasBankId,
        subtotal,
        biaya: biaya || 0,
        pendapatan: pendapatan || 0,
        total,
        keterangan,
        userId: (session.user as any).id,
        details: {
          create: details.map((d: any) => ({
            fakturBeliId: d.fakturBeliId,
            nominal: d.nominal,
            keterangan: d.keterangan || '',
          })),
        },
      },
      include: { details: true },
    })

    // Update status bayar tiap faktur beli
    for (const d of details) {
      const fb = await tx.fakturBeli.findUnique({ where: { id: d.fakturBeliId } })
      if (!fb) continue

      const totalDibayar = Number(fb.total) // simplified - in production sum all pelunasan
      const sisaHutang = Number(fb.total) - d.nominal

      await tx.fakturBeli.update({
        where: { id: d.fakturBeliId },
        data: {
          statusBayar: sisaHutang <= 0 ? 'Lunas' : 'Sebagian',
        },
      })
    }

    // Kurangi saldo kas
    await tx.kasBank.update({
      where: { id: kasBankId },
      data: { saldoAwal: { decrement: total } },
    })

    return ph
  })

  await createAuditLog({
    userId: (session.user as any).id,
    action: 'CREATE',
    tableName: 'pelunasan_hutang',
    recordId: ph.id.toString(),
    newData: ph,
  })

  return NextResponse.json(ph, { status: 201 })
}
