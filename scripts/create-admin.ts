// scripts/create-admin.ts
// Create default admin user

import "dotenv/config";
import { prisma } from "../lib/db";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";

const connectionString = process.env.DATABASE_URL;
console.log("Connection string:", connectionString ? "Found" : "NOT FOUND");

async function main() {
  console.log("🔧 Creating default admin user...");

  const configuredLoginId = process.env.DEFAULT_ADMIN_LOGIN_ID?.trim();
  const generatedLoginId = `superadmin_${randomBytes(3).toString("hex")}`;
  const loginId = configuredLoginId || generatedLoginId;

  // Check if manager user already exists with this login ID
  const existingAdmin = await prisma.user.findUnique({
    where: { loginId },
  });

  if (existingAdmin) {
    console.log("ℹ️  Admin user already exists!");
    return;
  }

  // Create admin password from env or secure random value
  const configuredPassword = process.env.DEFAULT_ADMIN_PASSWORD?.trim();
  const temporaryPassword = configuredPassword || randomBytes(16).toString("hex");
  const passwordHash = await bcrypt.hash(temporaryPassword, 10);

  const admin = await prisma.user.create({
    data: {
      loginId,
      namaLogin: "Administrator",
      passwordHash: passwordHash,
      aksesLevel: "Manager",
      status: true,
    },
  });

  console.log("✅ Admin user created successfully!");
  console.log("   Username:", loginId);
  if (configuredPassword) {
    console.log("   Password: loaded from DEFAULT_ADMIN_PASSWORD env");
  } else {
    console.log("   Temporary Password:", temporaryPassword);
    console.log("   IMPORTANT: change this password immediately after first login.");
  }
  console.log("   ID:", admin.id);
}

main()
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
