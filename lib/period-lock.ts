import { prisma } from "@/lib/db";

function currentPeriod(date = new Date()): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}${month}`;
}

export async function assertCurrentPeriodOpen(): Promise<void> {
  const periode = currentPeriod();
  const period = await prisma.periodeTutupBuku.findUnique({
    where: { periode },
    select: { status: true },
  });

  if (period?.status === "Closed") {
    throw new Error(`Periode ${periode} sudah ditutup, transaksi tidak diizinkan`);
  }
}
