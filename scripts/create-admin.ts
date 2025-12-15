// scripts/create-admin.ts
// Create default admin user

import "dotenv/config";
import { prisma } from "../lib/db";
import { Role } from "../lib/types";
import bcrypt from "bcryptjs";

const connectionString = process.env.DATABASE_URL;
console.log("Connection string:", connectionString ? "Found" : "NOT FOUND");

async function main() {
  console.log("🔧 Creating default admin user...");

  // Check if admin exists
  const existingAdmin = await prisma.user.findUnique({
    where: { username: "admin" },
  });

  if (existingAdmin) {
    console.log("ℹ️  Admin user already exists!");
    return;
  }

  // Create admin
  const passwordHash = await bcrypt.hash("admin123", 10);

  const admin = await prisma.user.create({
    data: {
      name: "Administrator",
      username: "admin",
      passwordHash: passwordHash,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  console.log("✅ Admin user created successfully!");
  console.log("   Username: admin");
  console.log("   Password: admin123");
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
