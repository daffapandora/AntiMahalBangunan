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
  const customerId = searchParams.get('customerId')

  const where: any = {}
  if (customerId) where.customerId = parseInt(customerId)

  const [data, total] = await Promise.all([
    db.pelunasanPiutang.findMany({
      where,
      include: {
        customer: { select: { id: true, kode: true, nama: true } },
        kasBank: { select: { id: true, nama: true } },
        details: {
          include: {
            fakturJual: { select: { id: true, nomor: true, total: true, statusBayar: true, tglJatuhTempo: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.pelunasanPiutang.count({ where }),
  ])

  return NextResponse.json({ data, total, page, limit })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { customerId, kasBankId, tipeBayar, details, biaya, pendapatan, keterangan } = body

  if (!customerId || !kasBankId || !tipeBayar || !details?.length) {
    return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 })
  }

  const nomor = await generateNomorDokumen('PP')
  const subtotal = details.reduce((sum: number, d: any) => sum + d.nominal, 0)
  const total = subtotal + (biaya || 0) - (pendapatan || 0)

  const pp = await db.$transaction(async (tx) => {
    const pp = await tx.pelunasanPiutang.create({
      data: {
        nomor,
        tanggal: new Date(),
        customerId,
        kasBankId,
        tipeBayar,
        subtotal,
        biaya: biaya || 0,
        pendapatan: pendapatan || 0,
        total,
        keterangan,
        userId: (session.user as any).id,
        details: {
          create: details.map((d: any) => ({
            fakturJualId: d.fakturJualId,
            nominal: d.nominal,
            keterangan: d.keterangan || '',
          })),
        },
      },
      include: { details: true },
    })

    // Update status bayar tiap faktur jual
    for (const d of details) {
      const fj = await tx.fakturJual.findUnique({ where: { id: d.fakturJualId } })
      if (!fj) continue
      const sisa = Number(fj.total) - d.nominal
      await tx.fakturJual.update({
        where: { id: d.fakturJualId },
        data: { statusBayar: sisa <= 0 ? 'Lunas' : 'Sebagian' },
      })
    }

    // Tambah saldo kas
    await tx.kasBank.update({
      where: { id: kasBankId },
      data: { saldoAwal: { increment: total } },
    })

    return pp
  })

  await createAuditLog({
    userId: (session.user as any).id,
    action: 'CREATE',
    tableName: 'pelunasan_piutang',
    recordId: pp.id.toString(),
    newData: pp,
  })

  return NextResponse.json(pp, { status: 201 })
}
