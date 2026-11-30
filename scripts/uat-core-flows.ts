import "dotenv/config";
import { prisma } from "../lib/db";

type Step = {
  name: string;
  ok: boolean;
  detail: string;
};

const baseUrl = (process.env.UAT_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const loginId = process.env.UAT_LOGIN_ID || "";
const password = process.env.UAT_PASSWORD || "";
const runWriteFlow = (process.env.UAT_WRITE_FLOW || "false").toLowerCase() === "true";

async function run(): Promise<void> {
  const steps: Step[] = [];

  if (!loginId || !password) {
    console.error("Missing env UAT_LOGIN_ID or UAT_PASSWORD");
    console.error("Example: UAT_LOGIN_ID=superadmin UAT_PASSWORD=secret npm run uat:core");
    process.exit(2);
  }

  let cookie = "";
  const cleanupIds: {
    poId?: number;
    grnId?: number;
    fakturId?: number;
    returId?: number;
  } = {};

  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ loginId, password }),
  });

  const loginJson = await loginRes.json().catch(() => ({}));
  const rawCookies = loginRes.headers.getSetCookie?.() || [];
  const setCookie = loginRes.headers.get("set-cookie") || "";
  const cookieParts = rawCookies.length > 0 ? rawCookies : setCookie.split(/,(?=[^;]+=[^;]+)/);
  cookie = cookieParts.map((c) => c.split(";")[0].trim()).filter(Boolean).join("; ");

  if (!loginRes.ok || !loginJson.success) {
    steps.push({
      name: "Login",
      ok: false,
      detail: loginJson.error || `HTTP ${loginRes.status}`,
    });
    printResultAndExit(steps);
    return;
  }

  steps.push({ name: "Login", ok: true, detail: `User ${loginJson.user?.namaLogin || loginId}` });

  // Probe auth-protected endpoint to ensure session is active
  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: cookie ? { Cookie: cookie } : undefined,
  });
  const meJson = await meRes.json().catch(() => ({}));
  steps.push({
    name: "Auth Session",
    ok: meRes.ok && !!meJson.success,
    detail: meRes.ok ? `Role ${meJson.user?.aksesLevel || "unknown"}` : `HTTP ${meRes.status}`,
  });

  const supplierRes = await fetch(`${baseUrl}/api/master/supplier?active=active`, {
    headers: cookie ? { Cookie: cookie } : undefined,
  });
  const supplierJson = await supplierRes.json().catch(() => ({}));
  steps.push({
    name: "Master Supplier API",
    ok: supplierRes.ok && !!supplierJson.success,
    detail: supplierRes.ok ? `${(supplierJson.data || []).length} rows` : `HTTP ${supplierRes.status}`,
  });

  const customerRes = await fetch(`${baseUrl}/api/master/customer?active=active`, {
    headers: cookie ? { Cookie: cookie } : undefined,
  });
  const customerJson = await customerRes.json().catch(() => ({}));
  steps.push({
    name: "Master Customer API",
    ok: customerRes.ok && !!customerJson.success,
    detail: customerRes.ok ? `${(customerJson.data || []).length} rows` : `HTTP ${customerRes.status}`,
  });

  const poRes = await fetch(`${baseUrl}/api/pembelian/po`, {
    headers: cookie ? { Cookie: cookie } : undefined,
  });
  const poJson = await poRes.json().catch(() => ({}));
  steps.push({
    name: "Pembelian PO API",
    ok: poRes.ok && !!poJson.success,
    detail: poRes.ok ? `${(poJson.data || []).length} rows` : `HTTP ${poRes.status}`,
  });

  const hutangHistoryRes = await fetch(`${baseUrl}/api/keuangan/pelunasan-hutang`, {
    headers: cookie ? { Cookie: cookie } : undefined,
  });
  const hutangHistoryJson = await hutangHistoryRes.json().catch(() => ({}));
  steps.push({
    name: "Pelunasan Hutang History API",
    ok: hutangHistoryRes.ok && !!hutangHistoryJson.success,
    detail: hutangHistoryRes.ok ? `${(hutangHistoryJson.data || []).length} rows` : `HTTP ${hutangHistoryRes.status}`,
  });

  const firstSupplierId = Number(supplierJson?.data?.[0]?.id || 0);
  if (Number.isInteger(firstSupplierId) && firstSupplierId > 0) {
    const openHutangRes = await fetch(
      `${baseUrl}/api/keuangan/pelunasan-hutang?mode=open-faktur&supplierId=${firstSupplierId}`,
      { headers: cookie ? { Cookie: cookie } : undefined }
    );
    const openHutangJson = await openHutangRes.json().catch(() => ({}));
    steps.push({
      name: "Open Hutang Faktur API",
      ok: openHutangRes.ok && !!openHutangJson.success,
      detail: openHutangRes.ok ? `${(openHutangJson.data || []).length} rows` : `HTTP ${openHutangRes.status}`,
    });
  }

  const firstCustomerId = Number(customerJson?.data?.[0]?.id || 0);
  if (Number.isInteger(firstCustomerId) && firstCustomerId > 0) {
    const openPiutangRes = await fetch(
      `${baseUrl}/api/keuangan/pelunasan-piutang?mode=open-faktur&customerId=${firstCustomerId}`,
      { headers: cookie ? { Cookie: cookie } : undefined }
    );
    const openPiutangJson = await openPiutangRes.json().catch(() => ({}));
    steps.push({
      name: "Open Piutang Faktur API",
      ok: openPiutangRes.ok && !!openPiutangJson.success,
      detail: openPiutangRes.ok ? `${(openPiutangJson.data || []).length} rows` : `HTTP ${openPiutangRes.status}`,
    });
  }

  if (runWriteFlow) {
    await runWriteModeUAT(steps, cookie, cleanupIds);
    await cleanupWriteMode(steps, cleanupIds);
  }

  printResultAndExit(steps);
}

async function runWriteModeUAT(
  steps: Step[],
  cookie: string,
  cleanupIds: { poId?: number; grnId?: number; fakturId?: number; returId?: number }
): Promise<void> {
  const authHeaders: Record<string, string> = { "Content-Type": "application/json" };
  if (cookie) authHeaders.Cookie = cookie;

  const [supplierRes, productRes] = await Promise.all([
    fetch(`${baseUrl}/api/master/supplier?active=active`, { headers: cookie ? { Cookie: cookie } : undefined }),
    fetch(`${baseUrl}/api/products`, { headers: cookie ? { Cookie: cookie } : undefined }),
  ]);
  const supplierJson = await supplierRes.json().catch(() => ({}));
  const productJson = await productRes.json().catch(() => ({}));

  const supplierId = Number(supplierJson?.data?.[0]?.id || 0);
  const productId = Number(productJson?.products?.[0]?.id || 0);
  const productBuyPrice = Number(productJson?.products?.[0]?.units?.[0]?.buyPrice || 1000);

  if (!(supplierRes.ok && supplierJson.success && supplierId > 0 && productId > 0)) {
    steps.push({
      name: "Write UAT Seed Lookup",
      ok: false,
      detail: "Supplier/produk untuk write UAT tidak tersedia",
    });
    return;
  }

  const poCreateRes = await fetch(`${baseUrl}/api/pembelian/po`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      supplierId,
      items: [{ barangId: productId, qty: 1, harga: productBuyPrice }],
      keterangan: "UAT write flow",
    }),
  });
  const poCreateJson = await poCreateRes.json().catch(() => ({}));
  cleanupIds.poId = Number(poCreateJson?.id || 0) || undefined;
  steps.push({
    name: "Write UAT Create PO",
    ok: poCreateRes.ok && !!poCreateJson.success && !!cleanupIds.poId,
    detail: poCreateRes.ok ? `id=${cleanupIds.poId || "-"}` : `HTTP ${poCreateRes.status}`,
  });
  if (!cleanupIds.poId) return;

  const grnCreateRes = await fetch(`${baseUrl}/api/pembelian/grn`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      poId: cleanupIds.poId,
      items: [{ barangId: productId, qty: 1, harga: productBuyPrice }],
      keterangan: "UAT write flow",
    }),
  });
  const grnCreateJson = await grnCreateRes.json().catch(() => ({}));
  cleanupIds.grnId = Number(grnCreateJson?.id || 0) || undefined;
  steps.push({
    name: "Write UAT Create GRN",
    ok: grnCreateRes.ok && !!grnCreateJson.success && !!cleanupIds.grnId,
    detail: grnCreateRes.ok ? `id=${cleanupIds.grnId || "-"}` : `HTTP ${grnCreateRes.status}`,
  });
  if (!cleanupIds.grnId) return;

  const fakturCreateRes = await fetch(`${baseUrl}/api/pembelian/faktur-beli`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      grnId: cleanupIds.grnId,
      supplierId,
      keterangan: "UAT write flow",
    }),
  });
  const fakturCreateJson = await fakturCreateRes.json().catch(() => ({}));
  cleanupIds.fakturId = Number(fakturCreateJson?.id || 0) || undefined;
  steps.push({
    name: "Write UAT Create Faktur",
    ok: fakturCreateRes.ok && !!fakturCreateJson.success && !!cleanupIds.fakturId,
    detail: fakturCreateRes.ok ? `id=${cleanupIds.fakturId || "-"}` : `HTTP ${fakturCreateRes.status}`,
  });
  if (!cleanupIds.fakturId) return;

  const returCreateRes = await fetch(`${baseUrl}/api/pembelian/retur`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      fakturBeliId: cleanupIds.fakturId,
      items: [{ barangId: productId, qty: 1, harga: productBuyPrice }],
      keterangan: "UAT write flow",
    }),
  });
  const returCreateJson = await returCreateRes.json().catch(() => ({}));
  cleanupIds.returId = Number(returCreateJson?.id || 0) || undefined;
  steps.push({
    name: "Write UAT Create Retur",
    ok: returCreateRes.ok && !!returCreateJson.success && !!cleanupIds.returId,
    detail: returCreateRes.ok ? `id=${cleanupIds.returId || "-"}` : `HTTP ${returCreateRes.status}`,
  });
}

async function cleanupWriteMode(
  steps: Step[],
  cleanupIds: { poId?: number; grnId?: number; fakturId?: number; returId?: number }
): Promise<void> {
  try {
    if (cleanupIds.returId) {
      await prisma.returPembelian.delete({ where: { id: cleanupIds.returId } });
    }
    if (cleanupIds.fakturId) {
      await prisma.fakturBeli.delete({ where: { id: cleanupIds.fakturId } });
    }
    if (cleanupIds.grnId) {
      await prisma.penerimaanBarang.delete({ where: { id: cleanupIds.grnId } });
    }
    if (cleanupIds.poId) {
      await prisma.purchaseOrder.delete({ where: { id: cleanupIds.poId } });
    }

    steps.push({
      name: "Write UAT Cleanup",
      ok: true,
      detail: "Dokumen uji berhasil dibersihkan",
    });
  } catch (error) {
    steps.push({
      name: "Write UAT Cleanup",
      ok: false,
      detail: error instanceof Error ? error.message : "Cleanup gagal",
    });
  }
}

function printResultAndExit(steps: Step[]): void {
  let failed = false;
  console.log("\\n=== UAT Core Flow Result ===");
  for (const step of steps) {
    if (!step.ok) failed = true;
    console.log(`${step.ok ? "PASS" : "FAIL"} | ${step.name} | ${step.detail}`);
  }
  console.log("============================\\n");
  prisma
    .$disconnect()
    .catch(() => undefined)
    .finally(() => process.exit(failed ? 1 : 0));
}

run().catch((error) => {
  console.error("UAT runner crashed:", error);
  prisma.$disconnect().catch(() => undefined);
  process.exit(1);
});

process.on("beforeExit", async () => {
  await prisma.$disconnect();
});
