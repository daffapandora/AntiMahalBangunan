// lib/auth.ts
// Authentication utilities using bcrypt and JWT

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "./db";
import { SessionUser, Role } from "./types";

const JWT_SECRET = process.env.NEXTAUTH_SECRET || "fallback-secret-change-in-production";
const SALT_ROUNDS = 10;

// ============================================
// PASSWORD UTILITIES
// ============================================

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ============================================
// JWT UTILITIES
// ============================================

export function generateToken(user: SessionUser): string {
  return jwt.sign(
    {
      userId: user.id,
      username: user.username,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export function verifyToken(token: string): { userId: string; username: string; role: Role } | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    return {
      userId: decoded.userId || decoded.id,
      username: decoded.username,
      role: decoded.role,
    };
  } catch {
    return null;
  }
}

// ============================================
// AUTHENTICATION FUNCTIONS
// ============================================

export async function authenticateUser(
  username: string,
  password: string
): Promise<SessionUser | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        name: true,
        username: true,
        passwordHash: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return null;
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return null;
    }

    return {
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
    };
  } catch (error) {
    console.error("Authentication error:", error);
    return null;
  }
}

// ============================================
// USER MANAGEMENT
// ============================================

export async function createUser(
  name: string,
  username: string,
  password: string,
  role: Role = Role.CASHIER
) {
  const passwordHash = await hashPassword(password);

  return prisma.user.create({
    data: {
      name,
      username,
      passwordHash,
      role,
    },
  });
}

export async function createDefaultAdminIfNotExists() {
  const adminExists = await prisma.user.findFirst({
    where: { role: Role.ADMIN },
  });

  if (!adminExists) {
    console.log("Creating default admin user...");
    await createUser("Admin", "admin", "admin123", Role.ADMIN);
    console.log("Default admin created: username=admin, password=admin123");
  }
}

// ============================================
// SESSION HELPERS
// ============================================

export function isAdmin(user: SessionUser | null): boolean {
  return user?.role === Role.ADMIN;
}

export function isCashier(user: SessionUser | null): boolean {
  return user?.role === Role.CASHIER;
}
