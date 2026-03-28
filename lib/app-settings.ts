import fs from "node:fs/promises";
import path from "node:path";

export interface AppSettings {
  storeName: string;
  storeAddress: string;
  storePhone: string;
  storeEmail: string;
  currency: string;
  taxRate: number;
  lowStockThreshold: number;
  autoBackup: boolean;
  emailNotifications: boolean;
  lowStockAlerts: boolean;
  receiptPrinter: string;
  showLogo: boolean;
  showTax: boolean;
}

const DEFAULT_SETTINGS: AppSettings = {
  storeName: "Anti Mahal Bangunan",
  storeAddress: "-",
  storePhone: "-",
  storeEmail: "-",
  currency: "IDR",
  taxRate: 11,
  lowStockThreshold: 10,
  autoBackup: true,
  emailNotifications: true,
  lowStockAlerts: true,
  receiptPrinter: "Thermal Printer 80mm",
  showLogo: true,
  showTax: true,
};

const SETTINGS_DIR = path.join(process.cwd(), "data");
const SETTINGS_PATH = path.join(SETTINGS_DIR, "app-settings.json");

export async function getAppSettings(): Promise<AppSettings> {
  try {
    const raw = await fs.readFile(SETTINGS_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveAppSettings(
  settings: Partial<AppSettings>
): Promise<AppSettings> {
  const next = {
    ...(await getAppSettings()),
    ...settings,
  };
  await fs.mkdir(SETTINGS_DIR, { recursive: true });
  await fs.writeFile(SETTINGS_PATH, JSON.stringify(next, null, 2), "utf-8");
  return next;
}
