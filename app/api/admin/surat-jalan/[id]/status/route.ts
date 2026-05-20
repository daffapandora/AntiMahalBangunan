import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { createAuditLog } from '@/lib/audit'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { status, keterangan } = await req.json()
  const validStatus = ['Disiapkan', 'Dikirim', 'Sampai', 'Selesai']

  if (!validStatus.includes(status)) {
    return NextResponse.json({ error: 'Status tidak valid' }, { status: 400 })
  }

  const sj = await db.suratJalan.update({
    where: { id: parseInt(params.id) },
    data: {
      status,
      keterangan,
      ...(status === 'Sampai' ? { tglSampai: new Date() } : {}),
      ...(status === 'Selesai' ? { tglSelesai: new Date() } : {}),
    },
  })

  await createAuditLog({
    userId: (session.user as any).id,
    action: 'UPDATE',
    tableName: 'surat_jalan',
    recordId: sj.id.toString(),
    newData: { status, keterangan },
  })

  return NextResponse.json(sj)
}
