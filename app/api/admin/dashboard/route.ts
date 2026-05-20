import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const startOfWeek = new Date(today)
  startOfWeek.setDate(today.getDate() - today.getDay())

  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)

  const sevenDaysAgo = new Date(today)
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)

  const [penjualanHarian, penjualanKemarin, penjualanBulan, 
    piutangOutstanding, hutangOutstanding, stokKritis,
    penjualan7Hari, topBarang] = await Promise.all([

    // Penjualan hari ini
    db.fakturJual.aggregate({
      where: { tanggal: { gte: today, lt: tomorrow } },
      _sum: { total: true },
      _count: { id: true },
    }),

    // Penjualan kemarin
    db.fakturJual.aggregate({
      where: {
        tanggal: {
          gte: new Date(new Date(today).setDate(today.getDate() - 1)),
          lt: today,
        },
      },
      _sum: { total: true },
    }),

    // Penjualan bulan ini
    db.fakturJual.aggregate({
      where: { tanggal: { gte: startOfMonth, lt: tomorrow } },
      _sum: { total: true },
      _count: { id: true },
    }),

    // Total piutang outstanding
    db.fakturJual.findMany({
      where: { tipeBayar: 'Piutang', statusBayar: { in: ['Belum', 'Sebagian'] } },
      include: {
        customer: { select: { id: true, nama: true } },
        pelunasanDetail: { select: { nominal: true } },
      },
      orderBy: { tglJatuhTempo: 'asc' },
      take: 5,
    }),

    // Hutang ke supplier outstanding
    db.fakturBeli.findMany({
      where: { statusBayar: { in: ['Belum', 'Sebagian'] } },
      include: {
        supplier: { select: { id: true, nama: true, top: true } },
        pelunasanDetail: { select: { nominal: true } },
      },
      orderBy: { createdAt: 'asc' },
      take: 5,
    }),

    // Stok kritis (stok <= minStok)
    db.$queryRaw`
      SELECT b.id, b.kode, b.nama, s.kode as satuan_nama,
             COALESCE(SUM(sb.stok), 0) as total_stok, b.min_stok
      FROM barang b
      JOIN satuan s ON s.id = b.satuan_id
      LEFT JOIN stok_barang sb ON sb.barang_id = b.id
      WHERE b.status = true
      GROUP BY b.id, b.kode, b.nama, s.kode, b.min_stok
      HAVING COALESCE(SUM(sb.stok), 0) <= b.min_stok AND b.min_stok > 0
      ORDER BY (COALESCE(SUM(sb.stok), 0) - b.min_stok) ASC
      LIMIT 10
    `,

    // Grafik penjualan 7 hari terakhir
    db.$queryRaw`
      SELECT DATE(tanggal) as tanggal, SUM(total) as total, COUNT(id) as jumlah
      FROM faktur_jual
      WHERE tanggal >= ${sevenDaysAgo}
      GROUP BY DATE(tanggal)
      ORDER BY DATE(tanggal) ASC
    `,

    // Top 5 barang terlaris bulan ini
    db.$queryRaw`
      SELECT b.id, b.kode, b.nama,
             SUM(fjd.qty) as total_qty,
             SUM(fjd.total) as total_nilai
      FROM faktur_jual_detail fjd
      JOIN barang b ON b.id = fjd.barang_id
      JOIN faktur_jual fj ON fj.id = fjd.fj_id
      WHERE fj.tanggal >= ${startOfMonth}
      GROUP BY b.id, b.kode, b.nama
      ORDER BY total_nilai DESC
      LIMIT 5
    `,
  ])

  // Hitung piutang overdue
  const now = new Date()
  const piutangData = piutangOutstanding.map((f) => {
    const dibayar = f.pelunasanDetail.reduce((s, d) => s + Number(d.nominal), 0)
    return {
      id: f.id,
      nomor: f.nomor,
      customer: f.customer,
      sisa: Number(f.total) - dibayar,
      tglJatuhTempo: f.tglJatuhTempo,
      isOverdue: f.tglJatuhTempo ? new Date(f.tglJatuhTempo) < now : false,
    }
  })

  const hutangData = hutangOutstanding.map((f) => {
    const dibayar = f.pelunasanDetail.reduce((s, d) => s + Number(d.nominal), 0)
    const jatuhTempo = new Date(f.createdAt)
    jatuhTempo.setDate(jatuhTempo.getDate() + (f.supplier.top || 30))
    return {
      id: f.id,
      nomor: f.nomor,
      supplier: f.supplier,
      sisa: Number(f.total) - dibayar,
      jatuhTempo,
      isOverdue: jatuhTempo < now,
    }
  })

  const totalPiutang = piutangOutstanding.reduce((sum, f) => {
    const dibayar = f.pelunasanDetail.reduce((s, d) => s + Number(d.nominal), 0)
    return sum + (Number(f.total) - dibayar)
  }, 0)

  const totalHutang = hutangOutstanding.reduce((sum, f) => {
    const dibayar = f.pelunasanDetail.reduce((s, d) => s + Number(d.nominal), 0)
    return sum + (Number(f.total) - dibayar)
  }, 0)

  const penjualanHarianTotal = Number(penjualanHarian._sum.total || 0)
  const penjualanKemarinTotal = Number(penjualanKemarin._sum.total || 0)
  const growthPersen = penjualanKemarinTotal > 0
    ? ((penjualanHarianTotal - penjualanKemarinTotal) / penjualanKemarinTotal) * 100
    : 0

  return NextResponse.json({
    penjualan: {
      hari_ini: penjualanHarianTotal,
      kemarin: penjualanKemarinTotal,
      growth_persen: Math.round(growthPersen * 10) / 10,
      jumlah_transaksi: penjualanHarian._count.id,
      bulan_ini: Number(penjualanBulan._sum.total || 0),
    },
    piutang: {
      total_outstanding: totalPiutang,
      daftar: piutangData,
      overdue_count: piutangData.filter((p) => p.isOverdue).length,
    },
    hutang: {
      total_outstanding: totalHutang,
      daftar: hutangData,
      jatuh_tempo_minggu_ini: hutangData.filter((h) => {
        const diff = (h.jatuhTempo.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        return diff <= 7 && diff >= 0
      }).length,
    },
    stok_kritis: stokKritis,
    grafik_7_hari: penjualan7Hari,
    top_barang: topBarang,
  })
}
