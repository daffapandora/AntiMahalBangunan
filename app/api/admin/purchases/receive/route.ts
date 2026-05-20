import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { createAuditLog } from '@/lib/audit'
import { generateNomorDokumen } from '@/lib/nomor-dokumen'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { poId, supplierId, tanggal, keterangan, details } = body

  if (!supplierId || !tanggal || !details?.length) {
    return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 })
  }

  const nomor = await generateNomorDokumen('GRN')

  const grn = await db.$transaction(async (tx) => {
    const grn = await tx.penerimaanBarang.create({
      data: {
        nomor,
        tanggal: new Date(tanggal),
        poId: poId || null,
        supplierId,
        keterangan,
        userId: (session.user as any).id,
        details: {
          create: details.map((d: any) => ({
            barangId: d.barangId,
            satuanId: d.satuanId,
            qty: d.qty,
            harga: d.harga,
            total: d.qty * d.harga,
          })),
        },
      },
      include: { details: true },
    })

    // Update stok barang di gudang
    for (const d of details) {
      await tx.stokBarang.upsert({
        where: { barangId_lokasi: { barangId: d.barangId, lokasi: 'Gudang' } },
        update: { stok: { increment: d.qty } },
        create: { barangId: d.barangId, lokasi: 'Gudang', stok: d.qty },
      })
    }

    // Update qtyDiterima di PO detail
    if (poId) {
      for (const d of details) {
        await tx.purchaseOrderDetail.updateMany({
          where: { poId, barangId: d.barangId },
          data: { qtyDiterima: { increment: d.qty } },
        })
      }

      // Cek apakah semua item sudah diterima
      const poDetails = await tx.purchaseOrderDetail.findMany({ where: { poId } })
      const allReceived = poDetails.every((d) => Number(d.qtyDiterima) >= Number(d.qty))
      await tx.purchaseOrder.update({
        where: { id: poId },
        data: { status: allReceived ? 'TerimaSemua' : 'TerimaSebagian' },
      })
    }

    return grn
  })

  await createAuditLog({
    userId: (session.user as any).id,
    action: 'CREATE',
    tableName: 'penerimaan_barang',
    recordId: grn.id.toString(),
    newData: grn,
  })

  return NextResponse.json(grn, { status: 201 })
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')

  const [data, total] = await Promise.all([
    db.penerimaanBarang.findMany({
      include: {
        supplier: { select: { id: true, nama: true } },
        po: { select: { id: true, nomor: true } },
        details: { include: { barang: { select: { nama: true } }, satuan: { select: { nama: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.penerimaanBarang.count(),
  ])

  return NextResponse.json({ data, total, page, limit })
}
