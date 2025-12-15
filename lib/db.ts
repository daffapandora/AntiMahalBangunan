// lib/db.ts
// Database client singleton

import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pool: Pool | undefined;
};

// Use DIRECT_URL for direct connection (better compatibility)
const databaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DIRECT_URL or DATABASE_URL must be set");
}

console.log("Database URL configured:", databaseUrl.substring(0, 30) + "...");

// Initialize pool only once
if (!globalForPrisma.pool) {
  console.log("Creating PostgreSQL connection pool...");
  globalForPrisma.pool = new Pool({ connectionString: databaseUrl });
}

const adapter = new PrismaPg(globalForPrisma.pool);

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

console.log("Prisma Client initialized with PostgreSQL adapter");

// Helper function to check database connection
export async function checkDbConnection(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error("Database connection failed:", error);
    return false;
  }
}
