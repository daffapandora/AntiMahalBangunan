import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { createAuditLog } from '@/lib/audit'

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const po = await db.purchaseOrder.findUnique({
    where: { id: parseInt(params.id) },
    include: {
      supplier: true,
      details: {
        include: {
          barang: { select: { id: true, kode: true, nama: true } },
          satuan: { select: { id: true, kode: true, nama: true } },
        },
      },
      penerimaanBarang: {
        include: {
          details: { include: { barang: true, satuan: true } },
        },
      },
    },
  })

  if (!po) return NextResponse.json({ error: 'PO tidak ditemukan' }, { status: 404 })
  return NextResponse.json(po)
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { status, keterangan } = body

  const po = await db.purchaseOrder.update({
    where: { id: parseInt(params.id) },
    data: { status, keterangan },
  })

  await createAuditLog({
    userId: (session.user as any).id,
    action: 'UPDATE',
    tableName: 'purchase_order',
    recordId: po.id.toString(),
    newData: body,
  })

  return NextResponse.json(po)
}
